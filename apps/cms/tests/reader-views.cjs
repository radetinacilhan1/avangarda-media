"use strict";
// Isolated Knex test, separate from all Strapi connections and credentials.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { trackView } = require("../src/api/article/controllers/article");
const { findLiveItem } = require("../src/public-live-item");

test("A public article or gallery detail excludes drafts even when publishedAt is not projected", async () => {
  for (const type of ["article","gallery"]) {
    const uid = "api::"+type+"."+type;
    const service = {
      async findMany(model, query) {
        assert.equal(model,uid);
        assert.equal(query.publicationState,"live");
        assert.equal(query.limit,1);
        assert.deepEqual(query.fields,["title"]);
        assert.deepEqual(query.filters.publishedAt,{ $notNull:true });
        return query.filters.id === 7 ? [{title:"Published"}] : [];
      }
    };
    const selection = { fields:["title"], filters:{id:7}, publicationState:"preview" };
    assert.equal(await findLiveItem(service, uid, "6", selection),null);
    assert.equal(await findLiveItem(service, uid, "7.5", selection),null);
    assert.equal((await findLiveItem(service, uid, "7", selection)).title,"Published");
  }
});

test("Counting a public visit preserves the last edit and skips hidden articles", async t => {
  const knex = require("knex");
  const db = knex({ client: "better-sqlite3", connection: { filename: ":memory:" }, useNullAsDefault: true });
  t.after(async () => { delete global.strapi; await db.destroy(); });
  const tableName = "stories";
  await db.schema.createTable(tableName, table => {
    table.increments("id");
    table.string("published");
    table.string("updated_at");
    table.integer("views");
  });
  const date = "2026-01-01T00:01:00.000Z";
  await db(tableName).insert([{ id: 1, published: date, updated_at: date, views: null },
    { id: 2, published: null, updated_at: date, views: 10 }]);
  global.strapi = { db: { connection: db, metadata: { get: uid => {
    assert.equal(uid, "api::article.article");
    return { tableName, attributes: { viewCount: { columnName: "views" }, publishedAt: { columnName: "published" } } };
  } } } };
  const view = async id => {
    const ctx = { params: { id }, notFound() { this.body = 404; }, badRequest() { this.body = 400; } };
    await trackView(ctx);
    return ctx.body;
  };
  const records = await Promise.all(Array.from({length: 6}, () => view(1)));
  assert.deepEqual(records.map(response => response.data.viewCount).sort(), [1, 2, 3, 4, 5, 6]);
  assert.equal(await view(2), 404);
  assert.equal(await view(3), 404);
  assert.equal(await view(-1), 400);
  const rows = await db(tableName).orderBy("id");
  assert.equal(rows[0].views, 6);
  assert.equal(rows[1].views, 10);
  assert.equal(rows[0].updated_at, date);
});
