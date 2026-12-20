"use strict";

// Offline checks with fake CMS data, including the direct EntityService return
// shape used by custom public controllers. No network or database writes.
const assert = require("node:assert/strict");
const schema = require("../src/api/article/content-types/article/schema.json");
const note = require("../src/components/editorial/publication-note.json");
const controller = require("../src/api/article/controllers/article");
const redact = require("../src/middlewares/private-editorial-fields")();
const { articleConfiguration, noteConfiguration } = require("../src/publication-note-layout");

const article = {
  id: 1, title: "Public", editorNote: "restricted-editor", homepagePlacement: { position: 2 },
  publicationNote: {
    isVisible: true, lead: "Javni uvod", explanation_en: "Public explanation",
    illustration: { id: 88, url: "/uploads/public.webp", alternativeText: "Illustration", adminLabel: "restricted-label" },
  },
  relatedArticles: [
    { editorNote: "restricted-relation", publicationNote: { isVisible: false, lead: "restricted-hidden", illustration: { url: "/uploads/restricted.webp" } } },
    { editor_note: "restricted-alias", publicationNote: { lead: "restricted-partial" } },
    { publicationNote: null, editorialNote: "Separate public signal" },
  ],
};

function context(path, query = {}) {
  return {
    path, query, params: { id: 1 },
    badRequest() { this.status = 400; },
  };
}

async function main() {
  assert.equal(schema.attributes.editorNote.private, true);
  assert.equal(schema.attributes.editorNote.searchable, false);
  assert.equal(schema.attributes.publicationNote.component, "editorial.publication-note");
  assert.equal(schema.attributes.publicationNote.repeatable, false);
  assert.equal(note.attributes.isVisible.default, true);
  assert.deepEqual(note.attributes.illustration.allowedTypes, ["images"]);
  assert.equal(note.attributes.illustration.multiple, false);
  const config = { metadatas: {}, settings: {}, layouts: { edit: [[{ name: "content" }], [{ name: "editorNote" }]] } };
  const articleLayout = articleConfiguration(config);
  assert.deepEqual(articleConfiguration(articleLayout), articleLayout);
  assert.deepEqual(articleLayout.layouts.edit.flat().map(field => field.name), ["content", "publicationNote", "editorNote"]);
  assert.equal(articleLayout.metadatas.editorNote.edit.editable, true);
  assert.deepEqual(noteConfiguration(config).layouts.edit.flat().map(field => field.name).sort(), Object.keys(note.attributes).sort());

  global.strapi = { entityService: {
    async findOne(uid, id, query) { assert.equal(query.publicationState, "live"); return article; },
    async findMany(uid, query) { assert.equal(query.publicationState, "live"); return [article]; },
  } };
  for (const [path, method] of [["/api/articles/1", "publicFindOne"], ["/api/articles", "publicFind"]]) {
    const ctx = context(path, {
      fields: ["title", "editorNote"], publicationState: "preview", sort: "publishedAt:desc",
      populate: { publicationNote: { populate: { illustration: { fields: ["url", "alternativeText"] } } } },
    });
    await redact(ctx, () => controller[method](ctx));
    const row = method === "publicFind" ? ctx.body.data[0] : ctx.body.data;
    assert.equal(row.title, article.title);
    assert.equal(row.publicationNote.illustration.url, "/uploads/public.webp");
    assert.equal(row.publicationNote.explanation_en, article.publicationNote.explanation_en);
    assert.equal(row.relatedArticles[2].editorialNote, "Separate public signal");
    assert.equal(row.relatedArticles[2].publicationNote, null);
    assert.deepEqual(row.relatedArticles[0].publicationNote, { isVisible: false });
    assert.deepEqual(row.relatedArticles[1].publicationNote, { isVisible: false });
    assert.doesNotMatch(JSON.stringify(ctx.body), /restricted|editor_?note|homepagePlacement/i);
  }
  for (const path of ["/api/homepage-config", "/api/team-members", "/api/galleries"]) {
    const ctx = context(path);
    await redact(ctx, async () => { ctx.body = { data: { headlineArticles: [article] } }; });
    assert.doesNotMatch(JSON.stringify(ctx.body), /restricted|editor_?note|homepagePlacement/i);
  }
  for (const query of [
    { filters: { editorNote: { $contains: "example" } } }, { sort: ["editorNote:asc"] },
    { sort: { editor_note: "desc" } }, { fields: ["editor_note as title"] },
    { populate: { relatedArticles: { filters: { editorNote: { $notNull: true } } } } },
    { filters: { publicationNote: { lead: { $contains: "example" } } } },
  ]) {
    const ctx = context("/api/articles", query);
    await redact(ctx, async () => assert.fail("Private filtering reached the controller"));
    assert.equal(ctx.status, 400);
  }
  for (const path of ["/content-manager/collection-types/api::article.article/1", "/admin"]) {
    const ctx = context(path, { sort: "editorNote:asc" });
    await redact(ctx, async () => { ctx.body = article; });
    assert.equal(ctx.body, article);
    assert.equal(ctx.body.editorNote, "restricted-editor");
    assert.equal(ctx.body.relatedArticles[0].publicationNote.lead, "restricted-hidden");
  }
  console.log("PASS private article note, nested public reads, hidden and partial components, illustration, field layout, admin isolation.");
}

main().catch(error => { console.error(error); process.exitCode = 1; });
