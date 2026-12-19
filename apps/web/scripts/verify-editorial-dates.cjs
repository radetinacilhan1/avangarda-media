"use strict";
// Offline checks against the public catalogues. Dates straddle the new year
// in a time zone west of UTC, so an unintended day shift is visible.
const assert = require("node:assert/strict");
const { load } = require("./photo-fixture.cjs");
const { articleDisplayDate } = load("@/lib/content");
const { formatDisplayDate } = load("@/lib/strapi");
const { getArticleYear, filterPublishedArticles } = load("@/lib/editorial");
const { buildArchiveCatalogue } = load("@/lib/archive-catalogue");
const { readArchiveState } = load("@/lib/archive-catalogue-state");
const { archiveSourceQuery } = load("@/lib/archive-source");
const { normalizeGalleryCollection } = load("@/lib/galleries");
const { selectedHeadlineArticles } = load("@/lib/headline-selection");
const { buildStoryMapData } = load("@/lib/story-map");
const { rankMostReadArticles } = load("@/lib/most-read");
const locations = [{ name: "Beograd", slug: "beograd", latitude: 44.78, longitude: 20.45 }];
const current = Object.freeze({ id: 1, title: "Story", slug: "story", section: "analysis", locations,
  editorialDate: "2000-01-01", publishedAt: "2026-10-15T12:00:00Z", updatedAt: "2026-10-16T12:00:00Z" });
const older = { ...current, id: 2, slug: "second", editorialDate: "2100-03-12", publishedAt: "2024-01-05T12:00:00Z" };
const draft = { ...older, id: 3, slug: "draft", publishedAt: null };
assert.equal(articleDisplayDate(draft), null);
assert.equal(articleDisplayDate({ ...current, editorialDate: "2026-02-29" }), current.publishedAt);
assert.equal(articleDisplayDate({ ...current, editorialDate: null }), current.publishedAt);
assert.equal(articleDisplayDate({ publishedAt: current.publishedAt }), current.publishedAt);
assert.equal(articleDisplayDate(older), older.editorialDate);
assert.deepEqual(rankMostReadArticles([older, draft, current]).map(row => row.id), [1, 2]);
assert.deepEqual(filterPublishedArticles([older, current], { sort: "newest" }).map(row => row.id), [1, 2]);
assert.deepEqual(filterPublishedArticles([older, current], { year: "2000" }).map(row => row.id), [1]);

const originalZone = process.env.TZ;
try {
  for (const zone of ["America/Los_Angeles", "Europe/Belgrade"]) {
    process.env.TZ = zone;
    assert.equal(getArticleYear(current), 2000);
    assert.equal(getArticleYear({ ...current, year: 1999 }), 1999, "Preserve explicit archive years");
    for (const lang of ["sr", "en", "tr", "fr", "de", "es", "el", "ar"]) {
      const expected = new Intl.DateTimeFormat(lang === "sr" ? "sr-Latn-RS" : lang === "en" ? "en-GB" : lang, {
        day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
      }).format(new Date("2000-01-01T12:00:00Z"));
      assert.equal(formatDisplayDate(articleDisplayDate(current), lang), expected);
      const query = new URL(archiveSourceQuery(lang, 0), "https://example.test").searchParams;
      assert(Array.from(query.values()).includes("editorialDate"));
      assert.equal(query.get("filters[publishedAt][$notNull]"), "true");
      const archive = buildArchiveCatalogue([older, current], lang, readArchiveState(new URLSearchParams()));
      assert.deepEqual(archive.items.map(item => item.id), ["1", "2"]);
      assert.equal(archive.items[0].date, expected);
      const [gallery] = normalizeGalleryCollection([{ id: 7, slug: "test", title: "Test",
        galleryDate: "1998-02-17", relatedArticles: [current] }], lang);
      assert.equal(gallery.galleryDate, "1998-02-17");
      assert.equal(articleDisplayDate(gallery.relatedArticles[0]), current.editorialDate);
      const headlines = selectedHeadlineArticles({
        headlineSelection: { initialized: true, articleIds: [3, 1] }, headlineArticles: [draft, current],
      }, lang);
      assert.deepEqual(headlines.map(row => row.id), [1]);
      assert.equal(headlines[0].publishedAt, current.publishedAt);
      const map = buildStoryMapData({ articles: [older, draft, current], documentaries: [], lang });
      assert.deepEqual(map.groups[0].entries.map(row => row.publishedAt), [current.publishedAt, older.publishedAt]);
      assert(map.groups[0].entries[0].date.includes("2000") || map.groups[0].entries[0].date.includes("٢٠٠٠"));
    }
  }
} finally {
  if (originalZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalZone;
}
console.log("PASS editorial dates in eight languages/two time zones, published order, draft exclusions, archive years and independent event dates.");
