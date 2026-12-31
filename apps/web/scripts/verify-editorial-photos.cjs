"use strict";
// node scripts/verify-editorial-photos.cjs [--browser] (optional local Playwright)
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { renderToStaticMarkup } = require("react-dom/server");
const { EditorialPhoto, load } = require("./photo-fixture.cjs");
const { coverPlacement, displayedRatio, photoRotation } = load("@/lib/photo-orientation");
const { normalizeGalleryCollection, getGallerySeoImage } = load("@/lib/galleries");
const { galleryFrames, stripIndexes, readFrame, frameCounter } = load("@/lib/gallery-reader");
const { getContentShareImage } = load("@/lib/content-share-image");
const { getRichTextHtml } = load("@/lib/richtext");
const { getImageCreditDisplay, formatPhotoDate, resolveCoverImageCredit, normalizeImageCredits, findImageCreditMatch } = load("@/lib/image-credits");
const original = "https://res.cloudinary.com/test/image/upload/v42/photograph.jpg";
const image = Object.freeze({ id: 8, url: original, formats: { large: { url: "/large.jpg" } }, width: 1200, height: 800 });
const fixture = { id: 1, title: "Gallery", slug: "gallery", images: Array.from({ length: 70 }, (_, i) => ({
  id: i + 1, image, rotation: [90, 270, 180, 0][i % 4], year: 2026, photoDate: "2026-10",
  caption: "Caption " + i, altText: "Alt " + i, showCredit: i !== 1,
})) };
const languages = { sr: "sr-Latn-RS", en: "en-GB", tr: "tr", fr: "fr", de: "de", es: "es", el: "el", ar: "ar" };
for (const [lang, locale] of Object.entries(languages)) {
  const [gallery, legacy] = normalizeGalleryCollection([fixture, {
    ...fixture, id: 2, images: [{ id: 88, image, year: 1977 }],
  }], lang);
  assert.equal(gallery.images.length, 70);
  assert.equal(new Set(gallery.images.map(row => row.id)).size, 70);
  assert.equal(legacy.coverImage.rotation, 0);
  assert.equal(legacy.coverImage.creditDisplay.suffixText, "1977");
  for (const [i, row] of gallery.images.entries()) {
    assert.equal(row.src, "/large.jpg");
    assert.equal(row.alt, "Alt " + i);
    assert.equal(row.caption, "Caption " + i);
    assert.equal(row.rotation, fixture.images[i].rotation);
  }
  assert.equal(gallery.images[1].creditDisplay, null);
  const frames = galleryFrames(gallery.images);
  assert.equal(frames.length, 70);
  assert.equal(frames[1].creditDisplay, null);
  assert.equal("credit" in frames[0], false);
  assert.equal(frames[readFrame("3", frames.length)].caption, "Caption 2");
  assert.deepEqual(stripIndexes(frames), [0]);
  const credit = gallery.coverImage.credit;
  for (const photoDate of ["2026-10", "2026-10-25"]) {
    const date = new Date("2026-10-25T00:00:00Z");
    const expected = new Intl.DateTimeFormat(locale, {
      timeZone: "UTC", day: photoDate.length === 10 ? "numeric" : undefined, month: "long", year: "numeric",
    }).format(date);
    assert.equal(getImageCreditDisplay({ ...credit, photoDate }, lang).suffixText, expected);
    assert.equal(getImageCreditDisplay({ ...credit, photoDate, showCredit: false }, lang), null);
  }
  assert.equal(formatPhotoDate({ ...credit, photoDate: "2026-02-30" }, lang), "2026");
  const html = getRichTextHtml("![](/large.jpg)", { lang, imageCredits: [fixture.images[0]], bodyImages: [
    { ...fixture.images[1], layout: "inline" }, { ...fixture.images[2], layout: "wide" },
  ] });
  assert.deepEqual(Array.from(html.matchAll(/data-photo-turn="(\d+)"/g), m => m[1]), ["90", "270", "180"]);
  assert.match(html, /article-media-block--inline/);
  assert.match(html, /article-media-block--wide/);
  assert.equal((html.match(/data-protected-media="true"/g) || []).length, 3);
  assert.equal((html.match(/class="article-media__credit"/g) || []).length, 2);
  assert.equal((html.match(/article-media__caption/g) || []).length, 3);
}

// Gallery links use the published story's own cover, including its editorial rotation.
const [linked] = normalizeGalleryCollection([{ ...fixture, relatedArticles: [
  { id: 3, slug: "story", title: "Story", publishedAt: "2026-10-01", cover: image, coverMeta: { rotation: 90 } },
  { id: 4, slug: "draft", title: "Draft", publishedAt: null },
] }], "sr");
assert.deepEqual(linked.relatedArticles.map(article => article.slug), ["story"]);
assert.equal(displayedRatio(linked.relatedArticles[0].photo), 800 / 1200);

// The archive skips repeated files but links to original album positions.
const [album] = normalizeGalleryCollection([{ ...fixture, images: [1, 1, 2, 3, 4, 5, 6, 7].map((n, i) => ({
  id: i + 1, image: { ...image, formats: {
    large: { url: "/large-" + n + ".jpg" }, small: { url: "/small-" + n + ".jpg" },
    thumbnail: { url: "/thumb-" + n + ".jpg" },
  } },
})) }], "sr");
const frames = galleryFrames(album.images);
assert.deepEqual(stripIndexes(frames), [0, 2, 3, 4, 5, 6]);
assert.equal(frames[2].thumbnailUrl, "/small-2.jpg");
assert.equal(frames[2].railUrl, "/thumb-2.jpg");
assert.equal(frameCounter(readFrame("8", 8), 8), "08 / 08");
for (const invalid of [null, "0", "9", "2.5", "-2", ["2"]]) assert.equal(readFrame(invalid, 8), 0);

assert.equal(photoRotation("90;display:none"), 0);
assert.equal(photoRotation(42), 0);
assert.equal(displayedRatio(coverPlacement({ cover: image, coverMeta: { rotation: 90 } })), 2 / 3);
assert.equal(displayedRatio(coverPlacement({ cover: image })), 1.5);
const legacyCredits = normalizeImageCredits([{
  image, authorName: "Original author", caption_en: "Original caption", altText_en: "Original alt",
  copyrightNotice: "Original rights", showCredit: false, watermark: true,
}], "en");
for (const rotation of [90, 270, 0]) {
  const meta = { id: 7, rotation, creditType: "avangarda", layout: "full", showCredit: true, downloadable: false, watermark: false };
  const resolved = resolveCoverImageCredit(meta, "en") || findImageCreditMatch("/large.jpg", legacyCredits);
  assert.equal(resolved, legacyCredits[0]);
  assert.equal(coverPlacement({ cover: image, coverMeta: meta }).rotation, rotation);
  assert.equal(getImageCreditDisplay(resolved, "en"), null);
  for (const override of [{ image }, { sourceName: "Agency" }, { showCredit: false }, { copyrightNotice: "Cover rights" },
    { photoDate: "2026-09" }, { caption_ar: "صورة" }, { altText_en: "Cover alt" }, { watermark: true }, { creditType: "own" }]) {
    assert.ok(resolveCoverImageCredit({ ...meta, ...override }, "en"));
  }
}
assert.ok(resolveCoverImageCredit({ rotation: null, creditType: "avangarda" }, "en"));
assert.equal(getGallerySeoImage({ shareImageUrl: original, shareImageRotation: 270 }), original.replace("/upload/", "/upload/a_270/"));
assert.match(getContentShareImage(original, "Story", "en", 90).url, /\/upload\/a_90\/c_fill,.*q_70,w_1200\//);
assert.equal(getGallerySeoImage({ shareImageUrl: original }), original);
console.log("PASS placement safety, 70 rows reusing an asset, legacy year, localized month/day, hidden credits, inline and share images in 8 languages.");

async function checkLayout() {
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ channel: process.env.PHOTO_BROWSER, headless: true });
  try {
    const page = await browser.newPage();
    await page.route("**/*", route => route.abort());
    const read = file => fs.readFileSync(path.join(__dirname, "../src", file), "utf8");
    const css = read("app/globals.css") + read("components/gallery-lightbox.module.css");
    const samples = [];
    for (const [width, height] of [[1200, 800], [800, 1200], [900, 900]]) {
      const src = "data:image/svg+xml;base64," + Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect fill="blue" width="100%" height="100%"/></svg>`).toString("base64");
      for (const rotation of [0, 90, 180, 270]) {
        const photo = { rotation, width, height };
        const img = (className, naturalSize = false) => renderToStaticMarkup(EditorialPhoto({ className, photo, naturalSize, width, height, alt: "Test", src }));
        samples.push(`<div class="case" data-angle="${rotation}">
          <div class="hero-showcase__frame">${img("hero-image")}</div>
          <div class="article-card__media">${img("article-card__media-image")}</div>
          <div class="gallery-inline-card__media">${img("gallery-inline-card__image")}</div>
          <button class="imageButton">${img("preview")}</button>
          <div class="stage" style="height:62vh">${img("image")}</div>
          <div class="article-cover-panel__figure">${img("article-cover-panel__image", true)}</div>
          <div class="article-richtext">${getRichTextHtml("", { bodyImages: [{ image: { src, url: src, width, height }, rotation }] })}</div>
        </div>`);
      }
    }
    await page.setContent(`<!doctype html><style>${css}</style><main style="max-width:840px">${samples.join("")}</main>`);
    let cases = 0;
    for (const [width, height] of [[390, 844], [768, 1024], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      for (const dir of ["ltr", "rtl"]) for (const theme of ["dark", "light", "bordeaux"]) {
        const errors = await page.evaluate(({ dir, theme }) => {
          document.documentElement.dir = dir;
          document.documentElement.dataset.theme = theme;
          const errors = [];
          const imgs = Array.from(document.images);
          if (imgs.length !== 84) errors.push("Unexpected image count " + imgs.length);
          if (document.documentElement.scrollWidth > innerWidth) errors.push("Horizontal overflow");
          for (const img of imgs) {
            const angle = Number(img.closest(".case").dataset.angle);
            const rect = img.getBoundingClientRect();
            const style = getComputedStyle(img);
            const container = angle ? img.parentElement : img;
            const label = [angle, img.width, img.height, container.className].join(" ");
            if (rect.width < 1 || rect.height < 1) errors.push("Missing image " + label);
            if (angle || Number(img.getAttribute("width")) <= Number(img.getAttribute("height")) || container.matches(".preview,.image")) {
              if (style.objectFit !== "contain") errors.push("Cropped " + label);
            }
            if (angle) {
              const box = container.getBoundingClientRect();
              if (["x", "y", "width", "height"].some(key => Math.abs(rect[key] - box[key]) > 1)) {
                errors.push("Frame mismatch " + label + " " + [rect.width, rect.height, box.width, box.height].join(" "));
              }
              const matrix = new DOMMatrix(style.transform);
              if (Math.round(Math.atan2(matrix.b, matrix.a) * 180 / Math.PI + 360) % 360 !== angle) errors.push("Wrong turn " + label);
            }
          }
          return errors;
        }, { dir, theme });
        assert.deepEqual(errors, [], [width, dir, theme, ...errors.slice(0, 8)].join(" / "));
        cases++;
      }
    }
    console.log("PASS " + cases + " desktop, tablet, phone, theme and direction combinations × 84 actual image frames.");
  } finally { await browser.close(); }
}

if (process.argv.includes("--browser")) checkLayout().catch(error => { console.error(error); process.exitCode = 1; });
