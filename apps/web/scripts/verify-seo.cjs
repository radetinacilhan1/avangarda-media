// Offline regression coverage. Never call the live CMS or Google.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const site = "https://avangarda.media";
const publishedAt = "2026-10-01T08:15:00Z";
const updatedAt = "2026-10-04T08:15:00Z";
const topic = { id: 1, slug: "topic-1", name: "Ekologija", name_en: "Ecology" };
const article = {
  slug: "example", title: "Naslov", title_en: "Title", content: "Tekst", content_en: "Text",
  content_ar: "Tekst", title_ar: "عنوان", publishedAt, updatedAt, section: "analysis",
  authors: [{ name: "Emir", slug: "author-5", email: "private" }], topics: [topic],
  seo: { seoTitle: "SEO", seoTitle_en: "Custom title", seoDescription_en: "Custom description" },
};
const articles = Array.from({ length: 251 }, (_, i) => ({ ...article, id: i + 1, slug: "article-" + i }));
const collections = {
  authors: [{ id: 1, slug: "author-5", bio: "Bio" }, { id: 2, slug: "writer", bio: "Bio" },
    { id: 3, slug: "empty-bio", bio: "  " }],
  articles: [...articles, { id: 252, slug: "draft", title: "Draft", publishedAt: null, topics: [{ slug: "draft-topic" }] }],
  galleries: [{ id: 1, slug: "gallery", title: "Slike", title_en: "Photos", publishedAt, updatedAt },
    { id: 2, slug: "draft-gallery", title: "Secret", publishedAt: null }],
  "team-members": [
    { id: 1, slug: "enabled", isActive: true, portfolioEnabled: true },
    { id: 2, slug: "disabled", isActive: true, portfolioEnabled: false },
    { id: 3, slug: "inactive", isActive: false, portfolioEnabled: true },
  ],
  "legal-resources": [{ id: 1, slug: "law", title: "Zakon", title_es: "Ley", publishedAt }],
  "human-rights": [{ id: 1, slug: "right", title: "Pravo", title_ar: "حق", publishedAt }],
};
let repeat = false;
let factsAvailable = true;
const get = async request => {
  const { pathname, searchParams } = new URL(request, site);
  const rows = collections[pathname.slice(5)];
  assert(rows, pathname);
  if (pathname === "/api/authors") assert.equal(searchParams.get("filters[bio][$notNull]"), "true");
  else if (pathname !== "/api/team-members") assert.equal(searchParams.get("filters[publishedAt][$notNull]"), "true");
  const start = repeat ? 0 : Number(searchParams.get("start"));
  const limit = Math.min(9, Number(searchParams.get("limit")));
  return { data: rows.slice(start, start + limit), meta: pathname === "/api/articles" ? { pagination: { total: rows.length } } : {} };
};

const cache = new Map();
function load(name) {
  if (name === "@/lib/fact-checks") return { fetchFactChecks: async () => ({
    available: factsAvailable,
    checks: [{ slug: "checked", availableLanguages: ["sr", "de"], updatedAt }],
  }) };
  if (!name.startsWith("@/")) return require(name);
  if (cache.has(name)) return cache.get(name).exports;
  const module = { exports: {} };
  cache.set(name, module);
  const file = path.resolve(__dirname, "../src", name.slice(2) + ".ts");
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("require", "module", "exports", code)(load, module, module.exports);
  if (name === "@/lib/strapi") module.exports.strapiGet = get;
  return module.exports;
}

(async () => {
  const { NextRequest } = require("next/server");
  const { middleware } = load("@/middleware");
  for (const [from, to, status, headers] of [
    ["/", "/sr", 308],
    ["/", "/es", 307, { "Accept-Language": "es-ES" }],
    ["/archive?page=2", "/fr/archive?page=2", 307, { cookie: "avangarda-language=fr" }],
    ["/search?lang=de&q=foo", "/de/search?q=foo", 308],
    ["/sr/author/author-5", "/sr/author/emir-bihorac", 308],
    ["/author/luka-pavlovic?lang=es", "/es/author/luka-pavlovic", 308],
    ["/en/topic/ekologija?lang=sr", "/en/topic/topic-1", 308],
    ["/ar/a/mi-pripadamo-prirodi", "/ar/a/mi-pripadamo-prirodi.", 308],
  ]) {
    const response = middleware(new NextRequest(site + from, { headers }));
    assert.equal(response.status, status, from);
    assert.equal(response.headers.get("Location"), site + to, from);
    if (status === 307) {
      assert.match(response.headers.get("Cache-Control"), /no-store/);
      assert.match(response.headers.get("Vary"), /Accept-Language, Cookie/);
    }
    assert.equal(middleware(new NextRequest(site + to, { headers })).status, 200, "No redirect chain");
  }
  for (const path of ["/api/daily-question/vote", "/google-test.html", "/sr", "/de/galerije"]) {
    assert.equal(middleware(new NextRequest(site + path)).status, 200);
  }
  const rewrite = middleware(new NextRequest(site + "/es/archive?page=2"));
  const internal = new NextRequest(rewrite.headers.get("x-middleware-rewrite"), {
    headers: { "x-avangarda-lang": "es", "x-avangarda-pathname": "/archive" },
  });
  assert.equal(middleware(internal).status, 200, "A second routing pass cannot redirect the page to itself");
  const sitemap = load("@/app/sitemap").default;
  const { buildSeoMetadata } = load("@/lib/seo");
  const { articleJsonLd, articleSeo } = load("@/lib/article-seo");
  const entries = await sitemap();
  const urls = new Map(entries.map(row => [row.url, row]));
  assert.equal(entries.length, urls.size);
  assert(urls.has(site + "/sr/author/writer"));
  assert(!urls.has(site + "/sr/author/empty-bio"));
  assert.equal(entries.filter(entry => entry.url.includes("/a/")).length, 502);
  for (const row of entries) {
    assert.doesNotMatch(row.url, /draft|inactive|disabled|search|author-5|api\/|odjek/);
    const links = row.alternates.languages;
    assert.equal(links["x-default"], links.sr);
    assert.equal(links[new URL(row.url).pathname.split("/")[1]], row.url);
    for (const target of Object.values(links)) assert.deepEqual(urls.get(target)?.alternates.languages, links);
  }
  for (const route of ["/en/a/article-250", "/ar/topic/topic-1", "/de/author/emir-bihorac",
    "/sr/people/enabled", "/ar/ljudska-prava/right", "/es/pravni-kompas/law", "/de/provera-cinjenica/checked",
    "/en/galerije/gallery", "/fr/archive", "/tr/podrzi"]) assert(urls.has(site + route), route);
  assert.equal(urls.get(site + "/en/a/article-250").lastModified, undefined);
  assert.equal(urls.get(site + "/en/galerije/gallery").lastModified.getTime(), Date.parse(updatedAt));
  assert(!urls.has(site + "/de/galerije/gallery"));
  assert(!urls.has(site + "/ar/a/article-250"));
  const metadata = buildSeoMetadata({ pathname: "/a/article-250", lang: "en", availableLanguages: ["sr", "en"] });
  assert.deepEqual(metadata.alternates.languages, urls.get(metadata.alternates.canonical).alternates.languages);
  assert.equal(buildSeoMetadata({ lang: "sr", pathname: "/search", noIndex: true }).robots.index, false);
  assert.deepEqual(articleSeo(article, "en"), { title: "Custom title", description: "Custom description" });
  assert.notEqual(articleSeo(article, "fr").title, article.seo.seoTitle);
  const script = articleJsonLd({
    slug: article.slug, lang: "en", authors: article.authors, section: "Analysis",
    article: { ...article, title: "</script><script>bad" },
  });
  assert.doesNotMatch(script, /<|private/);
  const data = JSON.parse(script);
  assert.equal(data["@type"], "Article");
  assert.equal(data.datePublished, publishedAt);
  assert.equal(data.dateModified, undefined);
  assert.equal(data.author[0].url, site + "/en/author/emir-bihorac");
  process.env.STRAPI_URL = "http://cms.test";
  factsAvailable = false;
  await assert.rejects(sitemap(), /Incomplete fact-check/);
  factsAvailable = true;
  repeat = true;
  await assert.rejects(sitemap(), /Repeated sitemap/);
  console.log("PASS SEO: paginated sitemap, 251 articles, reciprocal alternate links, CMS metadata, JSON-LD, publication and privacy checks.");
})().catch(error => { console.error(error); process.exitCode = 1; });
