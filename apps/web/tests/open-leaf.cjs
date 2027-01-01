"use strict";

// Exercise the real readers and link builders without touching the CMS or external sources.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const { renderToStaticMarkup } = require("react-dom/server");
const { load } = require("../scripts/photo-fixture.cjs");
const root = path.join(__dirname, "../src");
const rights = load("@/lib/human-rights");
let item, kind;
const mocks = {
  "@/components/site-header": { SiteHeader: () => null },
  "@/components/site-footer": { SiteFooter: () => null },
  "@/lib/human-rights": { ...rights, fetchLegalResourceBySlug: async () => item, fetchHumanRightBySlug: async () => item },
  "@/lib/legal-document-source": {
    resolveLegalDocumentSource: async () => ({ kind }),
    sanitizeLegalDocxFilename: slug => slug + ".docx",
    sanitizeLegalPdfFilename: slug => slug + ".pdf",
  },
};

function compile(name) {
  const fileName = path.join(root, name + ".tsx");
  const code = ts.transpileModule(fs.readFileSync(fileName, "utf8"), {
    fileName,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const mod = { exports: {} };
  const resolve = id => id.endsWith(".css") ? {} : mocks[id] || load(id);
  new Function("require", "module", "exports", code)(resolve, mod, mod.exports);
  return mod.exports;
}

mocks["./open-leaf-back"] = compile("components/open-leaf-back");
mocks["@/components/open-leaf"] = compile("components/open-leaf");
const documentPage = compile("app/(legacy)/pravni-kompas/[slug]/page").default;
const rightPage = compile("app/(legacy)/ljudska-prava/[slug]/page").default;
const read = async (route, lang) => renderToStaticMarkup(await route({ params: { slug: item.slug }, searchParams: { lang } }));
const record = {
  title: "Title", slug: "leaf", body: "", relatedArticles: [], relatedTopics: [], relatedLocations: [],
  whatIsThisFor: "", whoCanUseIt: "", whenToUseIt: "", relatedHumanRights: [], tags: [],
  type: "international_document", countryOrFramework: "council_of_europe", officialSourceUrl: "https://example.org/public.pdf",
};

(async () => {
  for (const lang of ["sr", "en", "tr", "fr", "de", "es", "el", "ar"]) {
    const copy = rights.getHumanRightsCopy(lang);
    kind = "verified-pdf";
    item = record;
    let html = await read(documentPage, lang);
    assert.match(html, /data-open-leaf="international_document"/);
    assert.ok(html.includes(copy.disclaimerCompact));
    assert.doesNotMatch(html, /#sect0/);
    assert.match(html, /id="readingLinks"/);
    assert.ok(html.includes("locale=" + lang + "&amp;mode=inline"));
    assert.ok(html.includes("locale=" + lang + "&amp;mode=attachment"));
    assert.match(html, /download="leaf.pdf"/);

    kind = "docx";
    item = { ...record, type: "template", whatIsThisFor: "Purpose", body: "Purpose", whoCanUseIt: "**Audience**" };
    html = await read(documentPage, lang);
    assert.match(html, /data-open-leaf="template"/);
    assert.match(html, /download="leaf.docx"/);
    assert.doesNotMatch(html, /mode=inline/);
    assert.equal(html.match(/Purpose/g)?.length, 1);
    assert.match(html, /<strong>Audience<\/strong>/);
    assert.ok(html.includes('href="#sect1"') && html.includes('id="sect1"'));

    kind = "unavailable";
    for (const type of ["guide", "explainer", "official_source", "institution"]) {
      item = { ...record, type, officialSourceUrl: "", body: "Content" };
      html = await read(documentPage, lang);
      assert.match(html, /data-open-leaf="other"/);
      assert.ok(html.includes(rights.getLegalResourceTypeLabel(type, lang) || type));
      assert.doesNotMatch(html, /legal-resource-download/);
    }

    item = {
      ...record, whatItMeans: "Meaning", body: "Complete text", whyItMatters: "Context",
      everydayExamples: "Examples", legalBasis: "Basis", serbiaFramework: "Domestic", internationalFramework: "International",
      relatedLegalResources: [{ slug: "another", title: "Resource" }],
    };
    html = await read(rightPage, lang);
    assert.match(html, /data-open-leaf="right"/);
    assert.match(html, /Meaning[\s\S]*Complete text[\s\S]*Context/);
    assert.equal(html.match(/id="sect\d+"/g)?.length, 6);
    assert.ok(html.includes('/' + lang + '/pravni-kompas/another'));
    assert.ok(html.includes('/' + lang + '/ljudska-prava#katalog-prava'));
  }
  console.log("PASS open leaf: source-only pages, TOC, default types, templates, downloads, full rights and relations across eight languages.");
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
