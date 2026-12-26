/* Offline integration test, including the public CMS's flat and wrapped relation layouts. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const modules = new Map();
function load(key) {
  if (key === "react") return { ...require("react"), cache: fn => fn };
  if (!key.startsWith("@/")) return require(key);
  if (modules.has(key)) return modules.get(key);
  const file = path.resolve(__dirname, "../src", key.slice(2) + ".ts");
  const module = { exports: {} };
  modules.set(key, module.exports);
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  new Function("module", "exports", "require", outputText)(module, module.exports, load);
  return module.exports;
}

const records = Array.from({ length: 125 }, (_, i) => ({
  id: i + 1, slug: "story-" + i, title: "Report " + i, section: "analysis", year: 2026,
  publishedAt: "2026-01-01", content: "Public text", authors: [], locations: [], topics: [],
}));
Object.assign(records[124], {
  title: "Jedan čovek, četiri grobnice", title_en: "One Man, Four Graves", title_ar: "حقوق الإنسان",
  authors: [{ name: "Đorđe Petrović", slug: "djordje-petrovic" }],
  topics: [{ name: "Društvo", name_en: "Society", slug: "drustvo" }],
  locations: [{ name: "Beograd", name_en: "Belgrade", slug: "beograd", active: true }],
  content: "<p>Radna <b>prava</b> zaposlenih</p>",
});
records[123].authors = { data: [{ attributes: { name: "Test Writer" } }] };
load("@/lib/strapi").strapiGet = async path => {
  const url = new URL(path, "https://cms.example");
  if (url.pathname !== "/api/articles") return { data: [] };
  const start = Number(url.searchParams.get("start"));
  const limit = Number(url.searchParams.get("limit"));
  assert.equal(url.searchParams.get("filters[publishedAt][$notNull]"), "true");
  return { data: records.slice(start, start + limit), meta: { pagination: { total: records.length } } };
};
const { searchContent } = load("@/lib/search");
async function run() {
  const find = (q, options = {}) => searchContent({ lang: "sr", q, ...options });
  for (const [q, lang] of [
    ["jedan COVEK cetiri grobnice", "sr"], ["гробнице човек", "sr"], ["DJORDJE petrovic", "sr"],
    ["radna prava", "sr"], ["one man four graves", "en"], ["Society", "en"], ["Belgrade", "en"],
    ["حقوق الانسان", "ar"],
  ]) {
    const { hits } = await find(q, { lang });
    const found = hits.find(hit => hit.href === "/" + lang + "/a/story-124");
    assert.ok(found, q);
    assert.deepEqual(found.authors, ["Đorđe Petrović"]);
  }
  assert.ok((await find("Test Writer")).hits.some(hit => hit.slug === "story-123"));
  assert.ok((await find("Society", { lang: "en" })).hits.some(hit => hit.href === "/en/topic/drustvo"));
  const ids = new Set();
  for (let page = 1; page <= 6; page++) {
    const result = await find("public text", { section: "analysis", year: "2026", page });
    assert.equal(result.page, page);
    assert.equal(result.total, 124);
    assert.equal(result.pageCount, 6);
    for (const hit of result.hits) ids.add(hit.id);
  }
  assert.equal(ids.size, 124);
  assert.equal((await find("public text", { year: "2025" })).total, 0);
  assert.equal((await find("!!!")).total, 0);
  console.log("Search passed: localized and unaccented terms, authors, topics, body, filters and all pages.");
}
run().catch(error => { console.error(error); process.exitCode = 1; });
