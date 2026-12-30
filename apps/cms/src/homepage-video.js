"use strict";

const { isStoryMapSelection } = require("./story-map-projection");

const languages = ["sr", "en", "tr", "fr", "de", "es", "el", "ar"];
const translated = (lang) => lang === "sr" ? "content" : "content_" + lang;

// Strapi and the web frontend are deployed from separate application roots.
// Return only a normalized watch URL. The web's player validates it again.
function watchUrl(input) {
  if (typeof input !== "string" || input.length > 2048) return null;
  try {
    const url = new URL(input.replace(/&(?:amp|#38|#x26);/gi, "&"));
    const host = url.hostname.toLowerCase();
    if (!["http:", "https:"].includes(url.protocol) || url.port || url.username || url.password) return null;
    const path = url.pathname.replace(/\/$/, "");
    let id;
    if (host === "youtu.be" || host === "www.youtu.be") id = path.slice(1);
    else if (/^(?:(?:www|m|music)\.)?youtube(?:-nocookie)?\.com$/.test(host)) {
      id = path === "/watch" ? url.searchParams.get("v") : /^\/(?:embed|shorts|live)\/([^/]+)$/.exec(path)?.[1];
    }
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    const raw = url.searchParams.get("start") || url.searchParams.get("t") || new URLSearchParams(url.hash.slice(1)).get("t") || "";
    const parts = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i.exec(raw);
    const seconds = parts ? Number(parts[1] || 0) * 3600 + Number(parts[2] || 0) * 60 + Number(parts[3] || 0) : 0;
    return "https://www.youtube.com/watch?v=" + id + (Number.isSafeInteger(seconds) && seconds > 0 ? "&t=" + seconds : "");
  } catch { return null; }
}

function firstVideo(body) {
  if (!body || typeof body !== "string") return null;
  // Observe source order, including the native @[video](...) syntax, Markdown,
  // plain links and legacy HTML. Code examples and hidden text aren't videos.
  const text = body
    .replace(/<!--[\s\S]*?-->|<(code|pre|script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/^\s*\x60{3}[\s\S]*?^\s*\x60{3}\s*$|^\s*~~~[\s\S]*?^\s*~~~\s*$|\x60[^\x60\n]*\x60/gm, " ")
    .replace(/<(?!a\b|iframe\b|https?:\/\/)[^>]*>/gi, " ");
  for (const match of text.matchAll(/(?:^|[\s([<>"'„“‘])((?:https?):\/\/[^\s<>"'“”‘’)\]]+)/gi)) {
    const video = watchUrl(match[1].replace(/[.,!:;?]+$/, ""));
    if (video) return video;
  }
  return null;
}

function projectHomepageVideo(row, locales = languages) {
  const { hideHomepageVideo, ...card } = row;
  const explicit = row.videoEmbedUrl?.trim();
  const selected = watchUrl(explicit);
  const homepageVideo = {};
  const base = !hideHomepageVideo && !explicit ? firstVideo(row.content) : null;
  for (const lang of locales) {
    const body = row[translated(lang)];
    homepageVideo[lang] = hideHomepageVideo ? null : explicit ? selected
      : lang !== "sr" && body?.trim() ? firstVideo(body) : base;
  }
  for (const lang of languages) delete card[translated(lang)];
  return { ...card, homepageVideo };
}

// Upgrade only the small public homepage projection, without changing full
// articles, arbitrary REST field selections, or loading the entire archive.
function homepageFeed(query) {
  const fields = query.fields;
  if (!Array.isArray(fields) || !fields.includes("videoEmbedUrl") || !fields.includes("signalText")
    || fields.some(field => /^content(?:_|$)/.test(field))
    || !Number.isInteger(Number(query.pagination?.pageSize)) || Number(query.pagination.pageSize) < 1
    || Number(query.pagination.pageSize) > 12) return null;
  const locales = languages.filter(lang => lang === "sr" || fields.includes("title_" + lang));
  return {
    query: { ...query, fields: [...new Set([...fields, "hideHomepageVideo", ...locales.map(translated)])] },
    project: row => projectHomepageVideo(row, locales),
  };
}

// The interview shelf, Front and story map ask for a bounded selection of public
// cards. Extract video on the server instead of returning all article bodies.
// hideHomepageVideo applies only to the homepage.
function previewFeed(query) {
  const { fields, pagination, filters } = query;
  const pageSize = Number(pagination?.pageSize);
  if (!["interview", "front"].includes(filters?.section?.$eq) && !isStoryMapSelection(query)) return null;
  if (!Array.isArray(fields) || !["title", "subtitle", "videoEmbedUrl"].every(name => fields.includes(name)) ||
      fields.some(name => /^(?:content(?:_|$)|hideHomepageVideo$|signalText$|\*$)/.test(name)) ||
      !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 100 ||
      query.limit != null || query.pageSize != null || pagination.limit != null) return null;
  const locales = languages.filter(lang => lang === "sr" || fields.includes("title_" + lang));
  return {
    query: { ...query, fields: [...fields, ...locales.map(translated)] },
    project(row) {
      const { homepageVideo: previewVideo, ...card } = projectHomepageVideo({ ...row, hideHomepageVideo: false }, locales);
      return { ...card, previewVideo };
    },
  };
}

module.exports = { watchUrl, firstVideo, projectHomepageVideo, homepageFeed, previewFeed };
