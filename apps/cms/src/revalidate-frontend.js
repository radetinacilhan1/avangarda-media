"use strict";

const REVALIDATION_TIMEOUT_MS = 5000;
const RETRY_DELAYS_MS = [1500, 6000];
let warnedMissingConfig = false;

function isViewCountOnlyUpdate(uid, event) {
  const fields = Object.keys(event?.params?.data || {});
  return uid === "api::article.article" && fields.includes("viewCount")
    && fields.every((field) => ["viewCount", "updatedAt"].includes(field));
}

function uniqueSlugs(values) {
  return Array.from(new Set(values.filter((value) => typeof value === "string" && value.trim()).map((value) => value.trim())));
}

async function getRevalidationContext(uid, id) {
  if (!id) return {};

  if (uid === "api::article.article") {
    const article = await strapi.entityService.findOne(uid, id, {
      fields: ["slug", "publishedAt"],
      populate: {
        authors: {
          fields: ["slug"],
          populate: { publicProfile: { fields: ["slug"] } },
        },
      },
    });
    const authors = Array.isArray(article?.authors) ? article.authors : [];

    return {
      slug: article?.slug,
      authorSlugs: uniqueSlugs(authors.map((author) => author?.slug)),
      profileSlugs: uniqueSlugs(authors.map((author) => author?.publicProfile?.slug)),
      published: Boolean(article?.publishedAt),
    };
  }

  if (uid === "api::author.author") {
    const author = await strapi.entityService.findOne(uid, id, {
      fields: ["slug"],
      populate: { publicProfile: { fields: ["slug"] } },
    });
    return {
      authorSlugs: uniqueSlugs([author?.slug]),
      profileSlugs: uniqueSlugs([author?.publicProfile?.slug]),
    };
  }

  if (uid === "api::team-member.team-member") {
    const member = await strapi.entityService.findOne(uid, id, { fields: ["slug"] });
    return { profileSlugs: uniqueSlugs([member?.slug]) };
  }

  if ([
    "api::gallery.gallery",
    "api::tag.tag",
    "api::topic.topic",
    "api::location.location",
  ].includes(uid)) {
    const entry = await strapi.entityService.findOne(uid, id, { fields: ["slug"] });
    return { slug: entry?.slug };
  }

  return {};
}

function mergeContexts(...contexts) {
  const values = contexts.filter(Boolean);
  return {
    slug: values.map((context) => context.slug).find(Boolean),
    authorSlugs: uniqueSlugs(values.flatMap((context) => context.authorSlugs || [])),
    profileSlugs: uniqueSlugs(values.flatMap((context) => context.profileSlugs || [])),
    published: values.some((context) => context.published === true),
  };
}

async function captureRevalidationContext(uid, event) {
  if (isViewCountOnlyUpdate(uid, event)) return;
  try {
    event.state = event.state || {};
    event.state.avangardaRevalidationContext = await getRevalidationContext(uid, event?.params?.where?.id);
  } catch {
    strapi.log.warn(`[revalidate] Could not capture previous ${uid} context`);
  }
}

async function notifyFrontend(uid, endpoint, secret, body, attempt = 0) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REVALIDATION_TIMEOUT_MS);
  let status;
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/json", "x-cms-revalidate-secret": secret },
      body,
      signal: controller.signal,
    });
    if (response.ok) return;
    status = response.status;
  } catch {
    // Never log the URL, headers, response body or raw transport exception.
  } finally {
    clearTimeout(timeout);
  }

  const transient = !status || status === 429 || status >= 500;
  const retry = transient && attempt < RETRY_DELAYS_MS.length;
  const reason = status ? `HTTP ${status}` : "network error or timeout";
  strapi.log.warn(`[revalidate] ${uid} ${reason} on attempt ${attempt + 1}${retry ? ", retry scheduled" : ""}`);
  if (retry) {
    // Keep retries outside the editor's request and reuse the committed
    // payload. A deleted article can no longer be fetched by ID.
    setTimeout(() => notifyFrontend(uid, endpoint, secret, body, attempt + 1), RETRY_DELAYS_MS[attempt]).unref();
  }
}

async function revalidateFrontend(uid, action, event) {
  // Read tracking is not an editorial change. Invalidating every view defeats ISR.
  // Rankings still refresh through the normal time-based data cache.
  if (action === "afterUpdate" && isViewCountOnlyUpdate(uid, event)) return;
  const { deferRevalidation } = require("./headline-selection");
  const id = event?.result?.id || event?.params?.where?.id;
  const key = action === "afterDeleteMany" ? "bulk-delete" : id || "selection";
  if (deferRevalidation(`${uid}:${key}`, () => revalidateFrontend(uid, action, event))) return;
  const endpoint = (process.env.FRONTEND_REVALIDATE_URL || process.env.CMS_REVALIDATE_URL || "").trim();
  const secret = (process.env.CMS_REVALIDATE_SECRET || "").trim();
  if (!endpoint || !secret) {
    if (!warnedMissingConfig && process.env.NODE_ENV === "production") {
      warnedMissingConfig = true;
      strapi.log.warn("[revalidate] Frontend revalidation URL or secret is missing");
    }
    return;
  }

  const previousContext = event?.state?.avangardaRevalidationContext;
  let currentContext;
  if (action === "afterUpdate" || action === "afterCreate") {
    try {
      currentContext = await getRevalidationContext(uid, id);
    } catch {
      strapi.log.warn(`[revalidate] Missing current ${uid} context, invalidating known paths and tags`);
    }
  }
  const bulkSlugs = action === "afterDeleteMany" ? uniqueSlugs(event?.slugs || []) : [];
  const resultFallback = {
    slug: event?.result?.slug || bulkSlugs[0],
    authorSlugs: uniqueSlugs([event?.result?.slug].filter(() => uid === "api::author.author")),
    profileSlugs: uniqueSlugs([event?.result?.slug].filter(() => uid === "api::team-member.team-member")),
    published: Boolean(event?.result?.publishedAt || bulkSlugs.length),
  };
  const context = mergeContexts(previousContext, currentContext, resultFallback);
  return notifyFrontend(uid, endpoint, secret, JSON.stringify({
    uid,
    event: action,
    changedFields: Object.keys(event?.params?.data || {}),
    ...context,
    ...(bulkSlugs.length ? { slugs: bulkSlugs } : {}),
  }));
}

module.exports = { captureRevalidationContext, revalidateFrontend };
