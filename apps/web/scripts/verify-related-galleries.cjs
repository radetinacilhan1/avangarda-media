"use strict";
// Render real localized gallery data and the article section without a server.
const assert = require("node:assert/strict");
const { renderToStaticMarkup } = require("react-dom/server");
const { load } = require("./photo-fixture.cjs");

const { ArticleRelatedGalleries } = load("@/components/article-related-galleries");
const { getGalleryCopy } = load("@/lib/galleries");
const render = (data, lang = "sr") => renderToStaticMarkup(ArticleRelatedGalleries({ value: { data }, lang }));
const titles = { sr: "Grad", en: "Town", tr: "Şehir", fr: "Cité", de: "Stadt", es: "Ciudad", el: "Πόλη", ar: "مدينة" };
const gallery = {
  id: 1, slug: "grad", title: titles.sr, publishedAt: "2026-01-02T00:00:00Z",
  ...Object.fromEntries(Object.entries(titles).map(([lang, title]) => ["title_" + lang, title])),
  description: "Private fixture text ".repeat(100), locationSummary: "Test City", galleryDate: "2026-01-01",
  images: Array.from({ length: 70 }, (_, index) => ({
    id: index + 1, altText: "Photo " + index, watermark: true, rotation: 90,
    image: { id: index + 1, url: "/photo-" + index + ".jpg", width: 1200, height: 800 },
  })),
};
assert.equal(render([]), "");
assert.equal(render([{ ...gallery, publishedAt: null }]), "");
for (const [lang, title] of Object.entries(titles)) {
  const copy = getGalleryCopy(lang);
  const first = render([gallery], lang);
  assert.ok(first.includes(copy.relatedGalleryLabel));
  assert.ok(first.includes(`href="/${lang}/galerije/grad"`));
  assert.ok(first.includes('alt="Photo 0"') && first.includes('data-photo-turn="90"') && first.includes('data-watermark="true"'));
  assert.equal(first.match(/<img\b/g).length, 1);
  const link = first.match(/<a\b[^>]*>(.*?)<\/a>/s)[1];
  assert.equal(link.replace(/<[^>]+>/g, "").trim(), title, "Only the localized title accompanies the photo");
  const second = { ...gallery, id: 2, slug: "dva", images: [], shareImage: { url: "/share.jpg" } };
  for (const count of [2, 3]) {
    const many = render([gallery, second, { ...gallery, id: 3, slug: "tri" }].slice(0, count), lang);
    assert.ok(many.includes(copy.relatedGalleriesLabel) && many.includes("/share.jpg"));
    assert.equal(many.match(/<a\b/g).length, count);
    assert.equal(many.match(/<img\b/g).length, count);
    assert.doesNotMatch(many, /<button|<p\b|Private fixture|Test City|2026-01/);
  }
}
console.log("Article galleries passed: 0, 1, 2, 3, draft exclusion, 70-photo fixture, 8 languages, linked cover and title only.");
