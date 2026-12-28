"use strict";

const { uid, idOf, languages, submissionArticle, cleanInput, visible, threadPage } = require("../../../comment-threads");

// The Next route also rate-limits submissions. Cover direct requests to
// Strapi without retaining addresses on comment records.
const requests = new Map();
function allow(ctx) {
  const now = Date.now(), key = ctx.request.ip;
  if (!key) return true;
  if (requests.size > 5000) for (const [k, value] of requests) if (value.until <= now) requests.delete(k);
  const prior = requests.get(key);
  if (!prior || prior.until <= now) {
    if (requests.size > 10000) return false;
    requests.set(key, { count: 1, until: now + 60_000 });
    return true;
  }
  return ++prior.count <= 60;
}
function languageFilter(language) {
  return { $or: [{ language }, { language: { $null: true } }] };
}

module.exports = {
  async publicCreate(ctx) {
    if (!allow(ctx)) return ctx.throw(429);
    const payload = cleanInput(ctx.request.body?.data || {});
    if (!payload) return ctx.badRequest("Neispravan komentar.");
    const data = await strapi.entityService.create(uid, { data: payload });
    ctx.body = {
      data: data.status === "approved" ? visible(data, payload.parent || null) : null,
      meta: { status: data.status === "approved" ? "approved" : "pending" },
    };
  },

  async publicReport(ctx) {
    if (!allow(ctx)) return ctx.throw(429);
    const { article, language } = ctx.request.body?.data || {};
    const id = idOf(ctx.params.id);
    if (!id || !idOf(article) || !languages.has(language)) return ctx.badRequest("Neispravna prijava.");
    const entry = await strapi.db.query(uid).findOne({
      select: ["id", "reported"],
      where: { id, article: { id: idOf(article), publishedAt: { $notNull: true } }, status: "approved", ...languageFilter(language) },
    });
    if (!entry) return ctx.notFound();
    if (!entry.reported) await strapi.entityService.update(uid, id, { data: { reported: true } });
    ctx.body = { data: { reported: true } };
  },

  async publicFind(ctx) {
    const q = ctx.query || {};
    const article = idOf(q.filters?.article?.id?.$eq ?? q.article);
    const language = q.lang || "sr";
    if (!article || !languages.has(language)) return ctx.badRequest("Članak ili jezik nije ispravan.");
    const story = await submissionArticle(article);
    if (!story) return ctx.notFound();
    const page = idOf(q.pagination?.page) || 1;
    const size = Math.min(idOf(q.pagination?.pageSize) || 10, 50);
    const rows = await strapi.entityService.findMany(uid, {
      filters: { article: { id: article }, ...languageFilter(language), status: "approved" },
      fields: ["content", "authorName", "createdAt", "wasReply"],
      populate: { parent: { fields: ["id"] } },
      sort: ["createdAt:asc", "id:asc"], limit: -1,
    });
    const result = threadPage(rows, page, size);
    result.meta.closed = story.commentsClosed === true;
    ctx.body = result;
  },
};
