const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

function load(file, mocks = {}) {
  const mod = { exports: {} };
  const source = fs.readFileSync(path.join(__dirname, "../src", file), "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX }
  }).outputText;
  new Function("require", "exports", js)(id => mocks[id] || require(id), mod.exports);
  return mod.exports;
}

const identity = x => x;
const { AnalysisNewspaper } = load("components/analysis-newspaper.tsx", {
  "@/lib/i18n": { getSectionLabel: () => "Analize.", withLang: identity },
  "@/lib/reader-page-copy": { readerPageCopy: { sr: { empty: "Nema tekstova", archive: "Arhiva" } } },
  "./editorial-photo": {},
  "./section-title": load("components/section-title.tsx", { "./section-title.module.css": { default: {} } }),
  "./analysis-newspaper.module.css": { default: {} }
});
for (const count of [0, 1, 2, 3, 4, 9, 15]) {
  const stories = Array.from({ length: count }, (_, id) => ({
    id, title: "Tekst " + id, href: "/sr/a/" + id, authors: []
  }));
  const html = renderToStaticMarkup(React.createElement(AnalysisNewspaper, { stories, lang: "sr" }));
  const ids = Array.from(html.matchAll(/data-analysis-id="(\d+)"/g), m => Number(m[1]));
  assert.deepEqual(ids, stories.slice(0, 9).map(s => s.id));
  assert.equal(html.includes("Nema tekstova"), count === 0);
  assert.equal(html.includes("＋"), count > 9);
  assert.equal((html.match(/<h1/g) || []).length, 1);
  assert.match(html, /Analize<span aria-hidden="true">\.<\/span>/);
}

const records = Array.from({ length: 46 }, (_, order) => ({
  id: order + 1, order, isActive: order !== 1, relatedSection: order === 2 ? "front" : "analysis",
  title: "Signal " + order, description: "Opis", value: String(order), showOnHomepage: order >= 4 && order < 7,
  source: order === 3 ? "" : "Izvor", sourceUrl: "https://example.org", date: "2026-01-01"
}));
const offsets = [];
const { fetchAnalysisSignals, fetchHomepageSignals } = load("lib/signals.ts", {
  "@/lib/content": { localizeTopic: identity, localizeArticle: identity },
  "@/lib/fallback-content": {},
  "@/lib/sections": { normalizeSectionSlug: identity },
  "@/lib/serbian-latin": { normalizeSerbianLatin: identity },
  "@/lib/runtime-content": { isDemoContentEnabled: () => false },
  "@/lib/signal-providers": { signalExternalProviders: [] },
  "@/lib/strapi": {
    unwrapStrapiCollection: rows => rows || [],
    unwrapStrapiSingle: () => null,
    async strapiGet(url) {
      const q = new URL(url, "https://example.org").searchParams;
      assert.equal(q.get("filters[isActive][$eq]"), "true");
      if (q.get("filters[showOnHomepage][$eq]") === "true") {
        return { data: records.filter(row => row.showOnHomepage) };
      }
      assert.equal(q.get("filters[relatedSection][$eq]"), "analysis");
      const start = Number(q.get("start"));
      offsets.push(start);
      return { data: records.slice(start, start + Number(q.get("limit"))), meta: {} };
    }
  }
});

(async () => {
  const items = await fetchAnalysisSignals("sr");
  assert.deepEqual(offsets, [0, 40]);
  assert.deepEqual(items.map(s => s.order), [0, ...records.slice(4).map(s => s.order)]);
  assert.equal(items[0].value, "0");
  assert.deepEqual((await fetchHomepageSignals("sr")).map(s => s.order), [4, 5, 6]);
  console.log("Analysis selection, pagination and separate homepage signals passed.");
})().catch(error => { console.error(error); process.exitCode = 1; });
