/* node tests/column-signature.cjs */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const { load } = require("../scripts/photo-fixture.cjs");

const fileName = path.resolve(__dirname, "../src/components/column-signature.tsx");
const code = ts.transpileModule(fs.readFileSync(fileName, "utf8"), {
  fileName,
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

function render(stories, lang = "sr") {
  let cursor = 0;
  const state = [];
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in state)) state[index] = initial;
      return [state[index], value => { state[index] = value; }];
    },
    useRef: current => ({ current }),
    useEffect: () => {}
  };
  const jsx = (type, props) => typeof type === "function" ? type(props) : { type, props };
  const imports = {
    "react": react,
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "./column-signature.module.css": { default: {} }
  };
  const mod = { exports: {} };
  new Function("require", "module", "exports", code)(id => imports[id] || load(id), mod, mod.exports);
  return () => {
    cursor = 0;
    return mod.exports.ColumnSignature({ stories, lang, title: "Kolumne" });
  };
}

function nodes(tree, type) {
  if (Array.isArray(tree)) return tree.flatMap(child => nodes(child, type));
  if (!tree?.props) return [];
  return [...(tree.type === type ? [tree.props] : []), ...nodes(tree.props.children, type)];
}
const author = { id: "one", name: "One", portrait: "one.jpg" };
const guest = { id: "guest", name: "Guest", portrait: "" };
const stories = Array.from({ length: 121 }, (_, id) => ({
  id, title: "Title " + id, date: String(id), image: "photo-" + id, href: "/sr/a/" + id,
  authors: id === 1 ? [author, guest] : id % 2 ? [author] : []
}));
const page = render(stories);
const links = tree => nodes(tree, "article").map(article => nodes(article.children, "a")[0].href);
assert.equal(new Set(links(page())).size, 121);
nodes(page(), "button")[1].onClick();
assert.equal(links(page()).length, 60);
assert.equal(nodes(nodes(page(), "article")[0].children, "img")[0].src, author.portrait);
nodes(page(), "button").find(b => b["aria-label"] === "Prethodna kolumna").onClick();
assert.equal(links(page())[0], "/sr/a/119");
assert.equal(new Set(links(page())).size, 60);
nodes(page(), "button").find(b => b["aria-label"] === "Sledeća kolumna").onClick();
assert.equal(links(page())[0], "/sr/a/1");

nodes(page(), "button")[2].onClick();
assert.deepEqual(links(page()), ["/sr/a/1"]);
assert.equal(nodes(page(), "button").length, 3);
assert.equal(nodes(nodes(page(), "article")[0].children, "img")[0].src, "photo-1", "No borrowed coauthor portrait");
nodes(page(), "button")[0].onClick();
assert.deepEqual(links(page()), stories.map(story => story.href));

const noImages = render([{ ...stories[1], authors: [guest], image: "" }], "ar")();
assert.equal(noImages.props.dir, "rtl");
assert.equal(nodes(noImages, "img").length, 0);
assert.ok(nodes(noImages, "bdi").some(node => node.children === guest.name));
const empty = render([], "de")();
assert.equal(nodes(empty, "button").length, 0);
assert.equal(nodes(empty, "a")[0].href, "/de/archive");
console.log("Column filters, complete archive, linked portraits and empty states passed.");
