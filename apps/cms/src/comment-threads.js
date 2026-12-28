"use strict";

const { errors } = require("@strapi/utils");
const uid = "api::comment.comment";
const articleUid = "api::article.article";
const languages = new Set(["sr", "en", "tr", "fr", "de", "es", "el", "ar"]);
const text = value => typeof value === "string" ? value.trim() : "";
function idOf(value) {
  const input = typeof value === "object" ? value?.id : value;
  return /^[1-9]\d*$/.test(String(input)) && Number.isSafeInteger(Number(input)) ? Number(input) : null;
}

function related(value) {
  const candidate = value?.set ?? value?.connect ?? value;
  return idOf(Array.isArray(candidate) ? candidate[0] : candidate);
}

function invalid(message) { throw new errors.ValidationError(message); }

async function submissionArticle(articleId) {
  const article = articleId && await strapi.entityService.findOne(articleUid, articleId, {
    fields: ["publishedAt", "commentsClosed"], publicationState: "live",
  });
  return article?.publishedAt ? article : null;
}

async function validateCreate(event) {
  const data = event.params.data;
  if (data.language && !languages.has(data.language)) invalid("Nepoznat jezik komentara.");
  const parentId = related(data.parent);
  data.wasReply = !!parentId;
  const articleId = related(data.article);
  if (!articleId && !parentId) return; // A historical, unattached entry in the admin.
  const article = await submissionArticle(articleId);
  if (!article || article.commentsClosed) invalid("Komentari su zatvoreni ili članak nije dostupan.");
  if (!parentId) return;
  const parent = await strapi.entityService.findOne(uid, parentId, {
    fields: ["language", "status"], populate: { article: { fields: ["id"] } },
  });
  if (!parent || parent.status !== "approved" || idOf(parent.article) !== articleId ||
      (parent.language && parent.language !== data.language)) {
    invalid("Izabrani komentar nije dostupan u ovom razgovoru.");
  }
}

// Parent, article and language are fixed at creation. A new entry can only
// point at an existing published comment, so no write can introduce a cycle.
async function validateUpdate(event) {
  const { data, where } = event.params;
  if (!["language", "parent", "article", "wasReply"].some(k => Object.hasOwn(data, k))) return;
  const previous = await strapi.db.query(uid).findOne({
    where, select: ["id", "language", "wasReply"], populate: { parent: { select: ["id"] }, article: { select: ["id"] } },
  });
  if (!previous) return;
  for (const field of ["parent", "article"]) {
    if (!Object.hasOwn(data, field)) continue;
    const change = data[field];
    const empty = Array.isArray(change?.connect) && !change.connect.length && !change.disconnect?.length && !change.set;
    if (!empty && related(change) !== related(previous[field])) invalid("Veza komentara sa člankom i roditeljem se ne menja.");
    delete data[field];
  }
  if (Object.hasOwn(data, "language") && (data.language || null) !== (previous.language || null)) invalid("Jezik niti se ne menja.");
  delete data.wasReply;
}

function validateUpdateMany(event) {
  if (["language", "parent", "article", "wasReply"].some(k => Object.hasOwn(event.params.data, k))) {
    invalid("Veze i jezik komentara se ne mogu menjati grupno.");
  }
}

function cleanInput(input) {
  const article = idOf(input.article);
  const parent = idOf(input.parent);
  const language = input.language || "sr";
  const content = text(input.content);
  const authorName = text(input.authorName);
  const authorEmail = text(input.authorEmail);
  if (!article || (input.parent != null && !parent) || !languages.has(language) || input.website ||
      content.length < 2 || content.length > 2000 || authorName.length > 80 || authorEmail.length > 160 ||
      (authorEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authorEmail))) return null;

  return {
    article, language, content, status: "approved", // Existing immediate publication policy.
    ...(parent && { parent }), ...(authorName && { authorName }), ...(authorEmail && { authorEmail }),
  };
}

function visible(row, parentId) {
  return {
    id: row.id, content: row.content, authorName: row.authorName || null,
    createdAt: row.createdAt, parentId, orphaned: Boolean(!parentId && (row.wasReply || row.parent)),
  };
}

// Page over whole trees, never over individual rows. Orphaned replies become
// roots. Use an iterative traversal so a long chain cannot exhaust the stack.
function threadPage(rows, page, pageSize) {
  const parents = new Map(rows.map(row => [row.id, idOf(row.parent)]));
  const replies = new Map(), roots = [], seen = new Set();
  for (const row of rows) {
    const parent = parents.get(row.id);
    if (!parents.has(parent) || parent === row.id) { roots.push(row); continue; }
    if (!replies.has(parent)) replies.set(parent, []);
    replies.get(parent).push(row);
  }
  const threads = [];
  for (const root of [...roots.reverse(), ...rows]) {
    if (seen.has(root.id)) continue;
    const stack = [[root, null]], items = [];
    while (stack.length) {
      const [item, parent] = stack.pop();
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(visible(item, parent));
      const children = replies.get(item.id) || [];
      for (let j = children.length - 1; j >= 0; j--) stack.push([children[j], item.id]);
    }
    threads.push(items);
  }
  const count = Math.max(1, Math.ceil(threads.length / pageSize));
  const current = Math.min(page, count);
  return {
    data: threads.slice((current - 1) * pageSize, current * pageSize).flat(),
    meta: { pagination: { page: current, pageSize, pageCount: count, total: rows.length, threads: threads.length } },
  };
}

module.exports = { uid, idOf, languages, submissionArticle, validateCreate, validateUpdate, validateUpdateMany, cleanInput, visible, threadPage };
