/* Offline map regression checks: node apps/web/tests/story-map.cjs */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const source = path.resolve(__dirname, "../src");
const loaded = new Map();
const calls = [];
let response = { data: [], meta: {} };
const unwrap = (value) => {
  const data = value?.data ?? value;
  return Array.isArray(data) ? data.map((item) => ({ ...(item.attributes || item), ...(item.id != null ? { id: item.id } : {}) })) : [];
};
const strapi = {
  unwrapStrapiCollection: unwrap,
  unwrapStrapiSingle: (value) => value?.data ?? value,
  getStrapiMediaUrl: (value) => value,
  strapiGet: async (url) => { calls.push(url); return typeof response === "function" ? response(url) : response; },
};
function load(file) {
  const filename = path.resolve(source, file);
  if (loaded.has(filename)) return loaded.get(filename).exports;
  const module = { exports: {} };
  loaded.set(filename, module);
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(compiled, {
    module, exports: module.exports, process: { env: { NODE_ENV: "test" } }, URL, URLSearchParams,
    require: (name) => name === "@/lib/strapi" ? strapi : name.startsWith("@/") ? load(`${name.slice(2)}.ts`) : require(name),
  }, { filename });
  return module.exports;
}
const markers = load("lib/story-map-markers.ts");
const map = load("lib/story-map.ts");
const sourceQueries = load("lib/story-map-source.ts");
const { box, fits, focusArea } = load("lib/story-map-layout.ts");
// A label can collide independently of its pin. Leaving a protected region
// restores the original pin without modifying the underlying list of stories.
for (const [width, height, mobile] of [[1597, 717, false], [768, 920, false], [320, 580, true], [390, 760, true]]) {
  const blocked = mobile
    ? [box(width/2, 85, width, 170), box(width-30, 225, 52, 100), box(width/2,height-100,width,200)]
    : [box(200, height/2, 400, height), box(width-40, 160, 60, 280), box(width-90, height-12, 180, 24)];
  const space = {width, height, blocked};
  const camera = focusArea(space);
  assert.ok(fits(space, box(camera.x, camera.y, 66, 66)));
  assert.ok(!fits(space, box(110, 88, 44, 44)));
  assert.ok(!fits(space, box(1, height/2, 44, 44)));
}
const protectedField = {width: 720, height: 500, blocked:[box(150,100,300,60)]};
assert.ok(fits(protectedField,box(200,170,58,58)));
assert.ok(!fits(protectedField,box(200,104,48,58)));
assert.ok(fits(protectedField,box(200,167,58,58)));
assert.ok(!fits(protectedField,box(200,166,58,58)));
const galleries = load("lib/galleries.ts");
const ilhan = { id: 2, name: "Ilhan Radetinac", slug: "ilhan-radetinac", mapColor: "#111111", mapEffect: "pulse", mapFigure: "reporter", photo: { formats: { thumbnail: { url: "/ilhan.jpg" } } } };
const berina = { id: 1, name: "Berina Škrijelj", slug: "berina-skrijelj", mapColor: "#7C3AED", mapEffect: "ring" };
const rogozna = { name: "Rogozna", name_ar: "روغوزنا", slug: "rogozna", latitude: 43.014444, longitude: 20.58 };
const alias = { ...rogozna, name: "Rogozna field", slug: "rogozna-field" };
const belgrade = { name: "Beograd", name_ar: "بلغراد", slug: "beograd", latitude: 44.7866, longitude: 20.4489 };
const article = { id: 10, title: "A coauthored story", slug: "story", publishedAt: "2026-09-19", authors: [ilhan, berina], locations: [rogozna, alias, belgrade], topics: [],
  subtitle: "Intro", subtitle_en: "English intro", cover: { url: "/story.jpg" }, coverMeta: { altText: "Photo", altText_ar: "صورة" },
  videoEmbedUrl: "https://youtu.be/A0B1C2D3E4f", previewVideo: { de: "https://youtu.be/_2z_AMhaLb3?t=60" } };
const documentary = { id: 20, title: "Film", slug: "film", description: "Film", date: "2026-09-19", mapLocation: "Rogozna", location: "روغوزنا", mapDirector: "Ilhan Radetinac", director: "Ilhan Radetinac", isActive: true, youtubeVideoId: "_2z_AMhaLb3" };
const gallery = { id: 30, title: "Photos", slug: "photos", publishedAt: "2026-09-19", authors: [berina], locations: [alias], topics: [], description: "Photos intro", description_en: "English photos", shareImage: { url: "/gallery.jpg" } };

async function main() {
  for (const lang of ["sr", "en", "tr", "fr", "de", "es", "el", "ar"]) {
    const data = map.buildStoryMapData({ articles: [article, { ...article, title: "Translation duplicate" }], documentaries: [documentary, { ...documentary, id: 21, mapLocation: undefined, location: undefined }], galleries: [gallery, { ...gallery, id: 31, locations: [] }], lang });
    assert.equal(data.groups.length, 2, "exact coordinates share one group; absent locations never create coordinates");
    const group = data.groups.find((item) => item.locationSlugs.includes("rogozna"));
    assert.equal(group.totalCount, 3, "coauthors, location aliases and duplicate translations must not inflate story count");
    assert.equal(group.locationSlugs.length, 2, "both real location identities stay addressable");
    assert.equal(group.articleCount, 1);
    assert.equal(group.documentaryCount, 1);
    assert.equal(group.galleryCount, 1);
    assert.equal(group.latitude, rogozna.latitude);
    assert.equal(group.longitude, rogozna.longitude);
    assert.equal(group.authors.length, 2);
    assert.equal(group.authors.find((author) => author.id === "author-2").color, "#111111");
    assert.equal(group.authors.find((author) => author.id === "author-1").color, "#7C3AED");
    const author = group.authors.find((item) => item.id === "author-2");
    assert.equal(author.figure, "reporter");
    assert.equal(author.photoUrl, "/ilhan.jpg");
    const story = group.entries.find(entry => entry.type === "article");
    assert.deepEqual([...story.locationSlugs], ["rogozna", "rogozna-field", "beograd"]);
    assert.equal(story.href, `/${lang}/a/story`);
    assert.equal(story.imageUrl, "/story.jpg");
    assert.equal(story.imageAlt, lang === "ar" ? "صورة" : "Photo");
    assert.equal(story.intro, "Intro");
    assert.equal(story.youtubeId, lang === "de" ? "_2z_AMhaLb3" : "A0B1C2D3E4f");
    if (lang === "de") assert(story.videoUrl.endsWith("&t=60"));
    const film = group.entries.find(entry => entry.type === "documentary");
    assert.equal(map.getStoryMapEntryLink(film, lang), `/${lang}/dokumentarci#dokumentarac-film`);
    assert.equal(film.youtubeId, "_2z_AMhaLb3");
    assert.equal(group.entries.find((entry) => entry.type === "documentary").authors[0].id, "author-2", "canonical documentary credit resolves to the populated author identity on every language");
    assert.equal(markers.summarizeMapStories(data.groups.flatMap((item) => item.entries)).totalCount, 3, "header and spatial cluster count each story once across locations");
    assert.equal(markers.getStoryMapMarkerKind(markers.summarizeMapStories(group.entries)), "mixed");
    const filtered = group.entries.filter((entry) => entry.type === "gallery");
    const summary = markers.summarizeMapStories(filtered);
    assert.equal(summary.totalCount, 1);
    assert.equal(summary.authors.length, 1, "filter recomputes colors from visible content");
    assert.equal(summary.authors[0].color, "#7C3AED");
    assert.equal(markers.getStoryMapMarkerKind(summary), "gallery");
    assert(markers.getStoryMapAuthorBackground(group.authors).includes("#111111"));
    assert(markers.getStoryMapAuthorBackground(group.authors).includes("#7C3AED"));
    assert.equal(markers.getStoryMapEffect(group.authors), "ring", "a shared marker uses one controlled effect");
    assert.equal(map.getStoryMapCopy(lang).galleriesLabel.length > 0, true);
    assert.equal(map.getStoryMapCopy(lang).legendLabel.length > 0, true);
  }
  const invalid = map.buildStoryMapData({ articles: [{ ...article, locations: [{ ...rogozna, latitude: 91 }, { ...belgrade, active: false }] }], documentaries: [{ ...documentary, mapLocation: "Unknown place", location: "Unknown place" }], lang: "sr" });
  assert.equal(invalid.groups.length, 0, "invalid, inactive and unknown locations are excluded");
  assert(map.resolveExistingStoryLocationHref({ name: "Rogozna", slug: "rogozna" }, "sr").includes("location=rogozna"));
  assert.equal(map.resolveExistingStoryLocationHref({ name: "Unknown location", slug: "unknown" }, "sr"), undefined);
  assert.equal(map.resolveExistingStoryLocationHref({ ...rogozna, active: false }, "sr"), undefined);
  assert.equal(map.resolveExistingStoryLocationHref({ ...rogozna, latitude: 91 }, "sr"), undefined);
  const fallback = markers.getStoryMapAuthorColor("author-999", "not-a-color");
  assert.equal(markers.getStoryMapAuthorColor("author-999"), fallback, "fallback is stable across refreshes");
  assert(markers.STORY_MAP_AUTHOR_PALETTE.includes(fallback));
  assert.equal(markers.getStoryMapAuthorColor("author-999", "#abcdef"), "#ABCDEF");
  assert.equal(markers.getStoryMapAuthorColor("ilhan-radetinac"), "#111111");
  assert.equal(markers.getStoryMapAuthorColor("berina-skrijelj"), "#7C3AED");
  assert.equal(markers.getStoryMapMarkerKind(markers.summarizeMapStories([{ id: "a", type: "article", authors: [] }])), "article");
  assert.equal(markers.getStoryMapMarkerKind(markers.summarizeMapStories([{ id: "d", type: "documentary", authors: [] }])), "documentary");

  for (const lang of ["sr", "en", "tr", "fr", "de", "es", "el", "ar"]) {
    calls.length = 0;
    response = { data: [article], meta: {} };
    const articles = await sourceQueries.fetchStoryMapArticles(lang);
    assert.equal(articles.length, 1);
    assert.equal(articles[0].subtitle, lang === "en" ? "English intro" : "Intro");
    response = { data: [gallery], meta: {} };
    const photos = await galleries.fetchStoryMapGalleries(lang);
    assert.equal(photos.length, 1);
    assert.equal(photos[0].description, lang === "en" ? "English photos" : "Photos intro");
    assert.equal(photos[0].imageUrl, "/gallery.jpg");
    assert.equal(calls.length, 2);
    for (const url of calls) {
      const params = new URLSearchParams(url.split("?")[1]);
      const fieldValues = [...params].filter(([key]) => key.includes("fields")).map(([, value]) => value);
      assert(!fieldValues.some(name => /^content(?:_|$)/.test(name)));
      assert(!/images|bodyImages/.test(url), "no bulk gallery rows or embedded images when a cover is available");
      assert(params.has(url.startsWith("/api/articles") ? "populate[cover][fields][0]" : "populate[shareImage][fields][0]"));
      assert(params.has("populate[authors][populate][photo][fields][0]"));
      assert(!fieldValues.includes("mapFigure"), "the old CMS has no mapFigure column");
      assert(fieldValues.includes("mapColor") && fieldValues.includes("mapEffect"));
      assert(fieldValues.includes("latitude") && fieldValues.includes("longitude"));
      assert(fieldValues.includes("title"));
      if (lang !== "sr") assert(fieldValues.includes(`title_${lang}`));
    }
  }
  for (const value of ["reporter", "photographer", "microphone", "backpack", "none"]) assert(markers.isStoryMapFigure(value));
  assert(!markers.isStoryMapFigure("invalid"));
  calls.length = 0;
  response = url => {
    if (url.includes("mapFigure")) throw Object.assign(new Error("old schema"), { status: 400 });
    return { data: [article], meta: {} };
  };
  assert.equal((await sourceQueries.fetchStoryMapArticles("sr")).length, 1);
  assert.equal(calls.length, 1, "rolling deployment works with the old CMS");
  calls.length = 0;
  response = url => url.includes("images")
    ? { data: [{ id: 32, images: [{ image: { url: "/actual-row.jpg" }, altText: "First image" }] }] }
    : { data: [{ ...gallery, id: 32, shareImage: null }, { ...gallery, id: 33, shareImage: null }, gallery] };
  const fallbackImages = await galleries.fetchStoryMapGalleries("sr");
  assert.equal(calls.length, 2, "one extra batch for all missing covers");
  assert.equal(fallbackImages[0].imageUrl, "/actual-row.jpg");
  assert.equal(fallbackImages[1].imageUrl, undefined, "never borrow another gallery's photo");
  assert.equal(fallbackImages[2].imageUrl, "/gallery.jpg");
  calls.length = 0;
  response = (url) => new URLSearchParams(url.split("?")[1]).get("pagination[page]") === "1" ? { data: Array.from({ length: 100 }, (_, id) => ({ ...article, id })), meta: { pagination: { pageCount: 2 } } } : { data: [{ ...article, id: 101 }], meta: { pagination: { pageCount: 2 } } };
  assert.equal((await sourceQueries.fetchStoryMapArticles("sr")).length, 101, "standard REST catalog pagination is complete");
  assert.equal(calls.length, 2);
  calls.length = 0;
  response = { data: Array.from({ length: 120 }, (_, id) => ({ ...article, id })), meta: {} };
  assert.equal((await sourceQueries.fetchStoryMapArticles("sr")).length, 120, "existing complete publicFind responses do not loop or truncate");
  assert.equal(calls.length, 1);
  console.log("story-map: identity, author segments, unique counts, filters, coordinates, shapes, eight languages and projected sources passed");
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
