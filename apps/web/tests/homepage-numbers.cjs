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
const { figureValue } = load("lib/homepage-figures.ts", { "@/lib/signal-value": load("lib/signal-value.ts") });
for (const value of ["%42,80", "42.80٪", "42,80 %"]) {
  const fact = figureValue({ value }, "sr");
  assert.equal(fact.number, "42,80");
  assert.equal(fact.graphic.percent, 42.8);
}
assert.equal(figureValue({ value: "0%" }, "sr").graphic.percent, 0);
assert.equal(figureValue({ value: "104%" }, "en").graphic, undefined);
assert.equal(figureValue({ value: "okvirno 120 ljudi" }, "sr").number, "okvirno 120 ljudi");

const posts = { value: "1.107.827 objava", methodNote: "Od toga 1.063.298 Facebook linkova i 44.529 tvitova." };
assert.equal(figureValue(posts, "sr").number, "1.107.827");
assert.equal(figureValue(posts, "sr").graphic.twitter, "44.529");
assert.equal(figureValue({ ...posts, value: "1.107.828 objava" }, "sr").graphic, undefined);
assert.equal(figureValue({ ...posts, methodNote: "1.063.298 korisnika i još 44.529 posetilaca" }, "sr").graphic, undefined);
const annual = {
  value: "+1,7 °C", date: "2023-12-31",
  description: "Prosek 2023. bio je 12,5 °C, uz odstupanje +1,7 °C od perioda 1981–2010.",
  methodNote: "Odstupanje od perioda 1981–2010 za 2023. sa srednjom temperaturom od 12,5 °C."
};
assert.equal(figureValue(annual, "sr").graphic.mean, "10,8");
assert.equal(figureValue({ ...annual, methodNote: "" }, "sr").graphic, undefined);
assert.equal(figureValue({ ...annual, value: "+3,2 °C" }, "sr").graphic, undefined);
assert.equal(figureValue({ ...annual, description: "Nedostaje podatak." }, "sr").graphic, undefined);

const css = { default: {} };
const { HomepageMetrics } = load("components/homepage-metrics.tsx", {
  "./homepage-numbers.module.css": css,
  "@/components/impact-counter": load("components/impact-counter.tsx", { "@/lib/visible-counter": load("lib/visible-counter.ts") })
});
const render = (metrics, lang = "sr") => renderToStaticMarkup(React.createElement(HomepageMetrics, { metrics, lang, locale: lang }));
const sample = { articlesCount: 51, topicsCount: 0, authorsCount: null, recentArticlesCount: 2 };
const html = render(sample);
assert.equal(render({}), "");
assert.equal(html.match(/>51</g).length, 1);
assert.equal(html.match(/>0</g).length, 1);
assert.match(html, /objavljena priča/);
assert.match(html, /objave u poslednjih 7 dana/);
assert.match(html, /Podatak nije dostupan/);
assert.match(render({ ...sample, articlesCount: 11 }), /objavljenih priča/);
for (const lang of ["sr", "en", "el", "de", "tr", "es", "fr", "ar"]) {
  assert.equal(render(sample, lang).match(/data-counter-id=/g).length, 4);
}
console.log("PASS homepage statistics, localized units, verified percentage, comparison and breakdown, absent and conflicting data");
