// Exercise the server-rendered section without CMS access or remote media.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { load } = require("../scripts/photo-fixture.cjs");

function component(name) {
  const fileName = path.join(__dirname, "../src/components/", name + ".tsx");
  const source = ts.transpileModule(fs.readFileSync(fileName, "utf8"), {
    fileName, compilerOptions: {
      module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
    },
  }).outputText;
  const exports = {};
  const resolve = id => id.endsWith(".css") ? {} : id.startsWith("./") ? component(id) : load(id);
  new Function("require", "exports", source)(resolve, exports);
  return exports;
}
const { InterviewCinema } = component("interview-cinema");
const render = (lang, stories) => renderToStaticMarkup(createElement(InterviewCinema, { lang, title: "Title", stories }));
const base = {
  id: 1, title: "One", href: "/story-1", intro: "Description", date: "Date",
  image: "/cover.jpg", thumbnail: "/small.jpg", alt: "Cover", videoUrl: null,
  authors: [{ id: "one", name: "Author", portrait: "/portrait.jpg", href: "/author" }],
};
const archive = Array.from({ length: 81 }, (_, i) => ({
  ...base, id: i + 1, title: "Conversation " + (i + 1), href: "/story-" + (i + 1),
  videoUrl: "https://youtu.be/AbCd1234567?t=75",
}));

for (const code of ["sr", "en", "tr", "de", "fr", "es", "el", "ar"]) {
  const none = render(code, []);
  assert(none.includes('href="/' + code + '/archive"'));
  assert.doesNotMatch(none, /<img|<iframe|<button/);

  const text = render(code, [base]);
  assert.doesNotMatch(text, /<button|youtube|<iframe/i);
  for (const value of [base.href, base.title, base.intro, base.date, base.image, base.authors[0].portrait]) {
    assert(text.includes(value));
  }
  const fallback = render(code, [{ ...base, image: "", authors: [], videoUrl: "https://invalid.test/watch?v=AbCd1234567" }]);
  assert.doesNotMatch(fallback, /<button|youtube|<iframe|src=""/i);
  assert(fallback.includes('href="/story-1"'));

  const films = render(code, archive);
  assert.equal((films.match(/aria-pressed="true"/g) || []).length, 1);
  assert.equal((films.match(/aria-pressed="false"/g) || []).length, archive.length - 1);
  assert.equal((films.match(/data-interview-player="waiting"/g) || []).length, 1);
  assert(films.includes("Conversation 81"));
  assert(films.includes('href="/story-81"'));
  assert(films.includes("https://www.youtube.com/watch?v=AbCd1234567&amp;t=75"));
  assert.doesNotMatch(films, /<iframe|youtube-nocookie/);
}
console.log("Interview cinema passed for empty, text, invalid video and 81 interviews in eight languages.");
