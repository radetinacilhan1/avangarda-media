const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const requests = [], responses = [];
const unwrap = value => value?.data ?? value;
const modules = new Map([
  ["@/lib/fallback-content", {}],
  ["@/lib/strapi", {
    getStrapiMediaUrl: url => url || "",
    unwrapStrapiCollection: value => unwrap(value) || [],
    unwrapStrapiSingle: unwrap,
    async strapiGet(url) {
      assert.match(url, /^\/api\/articles\?/);
      assert.ok(responses.length, "Unexpected request: " + url);
      requests.push(new URLSearchParams(url.split("?")[1]));
      return { data: responses.shift() };
    },
  }],
]);

function load(id) {
  if (modules.has(id)) return modules.get(id);
  if (!id.startsWith("@/")) return require(id);
  const source = fs.readFileSync(path.join(__dirname, "../src", id.slice(2) + ".ts"), "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const exports = {};
  modules.set(id, exports);
  new Function("require", "exports", js)(load, exports);
  return exports;
}

const { currentStories, buildAuthors, completeAuthorPosts } = load("@/lib/homepage-rail");

async function testCurrent() {
  const first = { id: 1, slug: "one", title: "One", publishedAt: "2026-02-03", cover: { url: "/one.jpg" } };
  const second = {
    id: 2, slug: "two", title: "Two", publishedAt: "2026-02-04", editorialDate: "2026-02-01",
    cover: { url: "/two.jpg", formats: { small: { url: "/two-small.jpg" } } },
    coverMeta: { altText_en: "Second cover", caption_en: "Second caption", rotation: 90 },
  };
  const latest = [first, second];
  assert.deepEqual(await currentStories([], [], "en"), []);
  assert.equal((await currentStories([], latest, "en"))[0].cover.src, "/one.jpg");
  const reordered = await currentStories([
    { id: first.id, link: "https://www.avangarda.media/sr/a/two/?lang=sr&ref=top#read", image: first.cover },
    { link: "/a/two", title: "Duplicate" },
  ], latest, "en");
  assert.deepEqual(reordered.map(s => s.href), ["/en/a/two?ref=top#read", "/en/a/one"]);
  assert.equal(reordered[0].title, "Two");
  assert.equal(reordered[0].published.iso, second.editorialDate);
  assert.equal(reordered[0].published.full, "February 1");
  assert.equal(reordered[0].cover.src, "/two-small.jpg");
  assert.equal(reordered[0].cover.alt, "Second cover");
  assert.equal(reordered[0].cover.caption, "Second caption");
  assert.equal(reordered[0].cover.photo.rotation, 90);
  assert.equal(reordered[1].cover, undefined);

  const [bare] = await currentStories([], [{ ...first, cover: null, publishedAt: null }, second], "sr");
  assert.equal(bare.cover, undefined);
  assert.equal(bare.published, undefined);
  const external = await currentStories([
    { link: "javascript:void(0)", title: "Invalid" },
    { link: "https://example.org/sr/a/one", title: "External" },
  ], latest, "ar");
  assert.equal(external[0].external, true);
  assert.equal(external[0].href, "https://example.org/sr/a/one");
  assert.equal(external[0].cover, undefined);
  assert.equal(external[0].published, undefined);
  assert.equal(external[1].href, "/ar/a/one");
  assert.equal(requests.length, 0);

  responses.push([{ ...first, slug: "old", title_es: "Anterior" }, { ...second, slug: "draft", publishedAt: null }]);
  const result = await currentStories([
    { link: "/a/draft" }, { link: "/en/a/old" }, { link: "/a/old" }, { link: "/a/missing" },
  ], latest, "es");
  assert.deepEqual(result.map(s => s.title), ["Anterior", "One", "Two"]);
  assert.equal(requests.length, 1);
  const query = requests.pop();
  assert.equal(query.get("limit"), "3");
  assert.equal(query.get("filters[publishedAt][$notNull]"), "true");
  assert.equal(query.get("fields[4]"), "title_es");
  assert.ok([...query.values()].includes("altText_es"));
}

async function testAuthors() {
  const people = [
    { slug: "ada", name: "Ada A", publicProfile: { slug: "editor" } },
    { slug: "ben", name: "Ben B", photo: { url: "/ben.jpg" } },
    { slug: "cy", name: "Cy C" },
  ];
  const profiles = [
    { slug: "editor", role: "Urednica", role_en: "Editor", portrait: { url: "/ada.jpg" } },
    { slug: "ben", portfolioEnabled: false, portrait: { url: "/disabled.jpg" } },
  ];
  const post = (id, ...slugs) => ({ id, title: "Post " + id, slug: "post-" + id, authors: slugs.map(slug => ({ slug })) });
  const latest = [post(5, "ada", "ben"), post(5, "ada"), post(4, "ada")];
  const authors = buildAuthors(people, profiles, latest, "en");
  assert.equal(authors.length, 3);
  assert.equal(authors[0].profileHref, "/en/people/editor");
  assert.equal(authors[0].role, "Editor");
  assert.equal(authors[0].portrait.src, "/ada.jpg");
  assert.equal(authors[1].profileHref, "/en/author/ben");
  assert.equal(authors[1].portrait.src, "/ben.jpg");
  assert.equal(authors[2].portrait, undefined);
  assert.equal(authors[2].initials, "CC");

  responses.push([post(5, "ben"), { ...post(3, "ben", "cy"), title_en: "Shared" }, post(2, "cy"), post(1, "cy")]);
  await completeAuthorPosts(authors, "en");
  assert.deepEqual(authors.map(author => author.posts.map(p => p.id)), [[5, 4], [5, 3], [3, 2]]);
  assert.equal(authors[1].posts[1].title, "Shared");
  await completeAuthorPosts(authors, "en");
  assert.equal(requests.length, 1, "One shared query, none when complete");
  const query = requests.pop();
  assert.equal(query.get("filters[authors][slug][$in][0]"), "ben");
  assert.equal(query.get("filters[authors][slug][$in][1]"), "cy");
  assert.equal(query.get("filters[authors][slug][$in][2]"), null);
  assert.equal(query.get("filters[publishedAt][$notNull]"), "true");
}

testCurrent().then(testAuthors).then(() => {
  console.log("PASS localized current list, cover and date identity, missing media, author profiles and batched bylines");
}).catch(error => { console.error(error); process.exitCode = 1; });
