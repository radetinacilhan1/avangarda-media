"use strict";
// Local in-memory assertions. No database, CMS or network access.
const test = require("node:test");
const assert = require("node:assert/strict");
const hooks = require("../src/api/article/content-types/article/lifecycles");
const { ARTICLE_UID, installHeadlineSelection, withSelectionTransaction } = require("../src/headline-selection");

test("article removal refreshes the frontend after commit, with bounded retries", async (t) => {
  const url = "http://localhost.invalid/api/revalidate-cms";
  const secret = "local-dummy-value";
  const env = { ...process.env, FRONTEND_REVALIDATE_URL: url, CMS_REVALIDATE_SECRET: secret };
  const original = process.env;
  process.env = env;
  t.after(() => { process.env = original; delete global.strapi; });
  const requests = [], responses = [], warnings = [], retries = [];
  t.mock.method(global, "fetch", async (endpoint, options) => {
    requests.push({ endpoint, ...options, body: JSON.parse(options.body) });
    const status = responses.shift() ?? 200;
    if (status === "network") throw new Error(secret);
    return { ok: status === 200, status };
  });
  t.mock.method(global, "setTimeout", (fn, delay) => ({
    unref() { retries.push({ fn, delay }); },
  }));
  const trx = () => ({
    select() { return this; }, orderBy() { return this; }, forUpdate() { return this; },
    async first() { return { id: 1, state: { initialized: true, articleIds: [] } }; },
  });
  const rows = [
    { id: 1, slug: "one", publishedAt: "2026-01-01", authors: [{ slug: "writer", publicProfile: { slug: "profile" } }] },
    { id: 2, slug: "two", publishedAt: "2026-01-01" },
    { id: 3, slug: "draft", publishedAt: null },
  ];
  let reads = 0, missing = false, decorated;
  const app = global.strapi = {
    log: { warn: (value) => warnings.push(value) },
    entityService: {
      async findOne() { reads++; if (missing) throw new Error(secret); return rows[0]; },
      decorate(fn) {
        decorated = fn({
          async findMany() { return rows; },
          async deleteMany() {
            const result = { count: 3 };
            await hooks.afterDeleteMany({ result });
            return result;
          },
        });
      },
    },
    db: {
      metadata: { get: () => ({ attributes: { headlineState: { columnName: "state" } } }) },
      async transaction(callback) {
        let commit;
        const initial = requests.length;
        const value = await callback({ trx, onCommit: fn => { commit = fn; } });
        assert.equal(requests.length, initial, "never send before commit");
        commit();
        return value;
      },
    },
  };
  const deletion = { params: { where: { id: 1 } }, result: { id: 1 } };
  await hooks.beforeDelete(deletion);
  missing = true;
  await assert.rejects(withSelectionTransaction(app, async () => {
    await hooks.afterDelete(deletion);
    throw new Error("rollback");
  }), /rollback/);
  assert.equal(requests.length, 0);
  responses.push(503, 429, 200);
  await withSelectionTransaction(app, () => hooks.afterDelete(deletion));
  assert.equal(reads, 1, "no lookup after deletion");
  assert.equal(requests.length, 1);
  const request = requests[0];
  assert.equal(request.endpoint, url);
  assert.equal(request.redirect, "manual");
  assert.equal(request.headers["x-cms-revalidate-secret"], secret);
  assert.equal(request.body.slug, "one");
  assert.deepEqual(request.body.authorSlugs, ["writer"]);
  assert.deepEqual(request.body.profileSlugs, ["profile"]);
  assert.equal(retries.length, 1);
  const firstDelay = retries[0].delay;
  await retries.shift().fn();
  assert.ok(retries[0].delay > firstDelay);
  await retries.shift().fn();
  assert.deepEqual(requests[2].body, request.body);
  assert.equal(retries.length, 0);

  installHeadlineSelection(app);
  await decorated.deleteMany(ARTICLE_UID, {});
  assert.equal(requests.length, 4, "one bulk notification, including database hook");
  assert.deepEqual(requests.at(-1).body.slugs, ["one", "two"]);
  assert.equal(requests.at(-1).body.event, "afterDeleteMany");
  await hooks.afterDeleteMany({ result: { count: 0 } });
  assert.equal(requests.length, 4);
  await hooks.afterDeleteMany({ result: { count: 1 } });
  assert.equal(requests.at(-1).body.uid, ARTICLE_UID, "tags even if no slugs supplied");
  assert.equal(requests.length, 5);
  responses.push(401);
  await hooks.afterUpdate({ params: { data: { publishedAt: null } }, result: { id: 1, slug: "one" } });
  assert.equal(requests.at(-1).body.slug, "one", "unpublish survives context read failure");
  assert.equal(retries.length, 0, "no retry on auth errors");
  responses.push("network", 503, 503);
  await hooks.afterUpdateMany({ params: { data: { publishedAt: null } }, result: { count: 3 } });
  await retries.shift().fn();
  await retries.shift().fn();
  assert.equal(requests.length, 9);
  assert.equal(retries.length, 0, "at most three attempts");
  assert.ok(!warnings.join(" ").includes(secret));
});
