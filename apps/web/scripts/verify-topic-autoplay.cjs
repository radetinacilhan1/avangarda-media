"use strict";
// Keep the documented command. The Kolaž directory must never autoplay.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function load(file, imports = {}, document) {
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, "../src", file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX }
  }).outputText;
  const exports = {};
  const resolve = name => imports[name] ?? assert.fail("Unexpected import " + name);
  const noAutoplay = () => assert.fail("The topic directory must not schedule autoplay");
  const window = { setTimeout: noAutoplay, setInterval: noAutoplay, requestAnimationFrame: noAutoplay };
  new Function("require", "exports", "document", "window", ...Object.keys(window), code)(
    resolve, exports, document, window, ...Object.values(window)
  );
  return exports;
}

const topics = load("lib/kolaz-topics.ts");
const { topicKey, topicCovers, topicCopy } = topics;
const item = (slug, name, lang = "sr") => ({ slug, name, href: `/${lang}/topic/${slug}` });
const featured = [
  item("topic-1", "البيئة", "ar"), item("geopolitika", "الجغرافيا السياسية", "ar"),
  item("topic-5", "الهوية", "ar"), item("istorija", "التاريخ", "ar")
];
const arts = ["ekologija", "geopolitika", "identitet", "istorija"];
const shuffled = [item("unrelated", "Istorija", "ar"), ...featured.slice().reverse()];
assert.deepEqual(topicCovers(shuffled), featured.map((row, i) => ({ ...row, art: arts[i] })));
const fallback = [item("identitet", "Identity", "en"), item("ekologija", "Ecology", "en")];
assert.deepEqual(topicCovers(fallback), [
  { ...fallback[1], art: "ekologija" }, { ...fallback[0], art: "identitet" }
]);
for (const lang of ["sr", "en", "tr", "fr", "de", "es", "el", "ar"]) {
  assert.equal(topicCopy[lang].length, 4);
  assert.ok(topicCopy[lang].every(text => text.trim()));
}
assert.equal(topicKey("  ČĆŠŽĐ ", "sr"), "ccszdj");
assert.equal(topicKey("İSTANBUL", "tr"), "istanbul");
assert.equal(topicKey("Κόσμος", "el"), topicKey("ΚΟΣΜΟΣ", "el"));

// Render the component offline and drive its real change, toggle and Escape handlers.
const hooks = [], listeners = new Map();
let index, effect, focused;
const react = {
  useState(initial) {
    const slot = index++;
    return [hooks[slot] ??= initial, value => { hooks[slot] = value; }];
  },
  useRef(initial) { return hooks[index++] ??= { current: initial }; },
  useEffect(run, deps) {
    const slot = index++;
    const previous = hooks[slot];
    if (!previous || deps.some((value, i) => value !== previous.deps[i])) {
      effect = () => { previous?.cleanup?.(); hooks[slot] = { deps, cleanup: run() }; };
    }
  }
};
const document = {
  addEventListener(type, fn) { listeners.set(type, fn); },
  removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type); }
};
const jsx = (type, props) => ({ type, props });
const { HomeTopicStrip } = load("components/topic-strip.tsx", {
  "react": react, "react/jsx-runtime": { jsx, jsxs: jsx },
  "@/lib/kolaz-topics": topics, "./kolaz.module.css": { default: {} }
}, document);
function flatten(node) {
  if (Array.isArray(node)) return node.flatMap(flatten);
  return node?.props ? [node, ...flatten(node.props.children)] : [];
}
function render(items, lang = "sr") {
  index = 0;
  effect = null;
  const nodes = flatten(HomeTopicStrip({ items, lang, label: "Teme" }));
  for (const { type, props } of nodes) {
    if (props.ref) props.ref.current = { focus() { focused = type; } };
  }
  effect?.();
  return type => nodes.filter(node => node.type === type).map(node => node.props);
}
assert.equal(render([])("section").length, 0);
const arabic = render(shuffled, "ar");
assert.deepEqual(arabic("a").filter(a => a["data-art"]).map(a => a.href), featured.map(row => row.href));
const items = [item("topic-7", "Društvo"), item("rights", "Građanska prava"), item("history", "Sećanje")];
let get = render(items);
assert.equal(get("button").length, 1, "No carousel playback controls");
assert.equal(get("button")[0]["aria-expanded"], false);
assert.equal(get("button")[0].children[0].props.children, "Sve teme (3)");
get("button")[0].onClick();
get = render(items);
assert.equal(focused, "input");
assert.equal(get("button")[0]["aria-expanded"], true);
assert.equal(get("div").find(div => div.id === "topic-directory").hidden, false);
for (const [value, expected] of [[" DRUSTVO ", [items[0]]], ["gradj", [items[1]]], ["secanje", [items[2]]], ["xyz", []]]) {
  get("input")[0].onChange({ target: { value } });
  get = render(items);
  assert.deepEqual(get("a").map(a => a.href), expected.map(row => row.href));
  assert.equal(get("output")[0].children.join(""), expected.length + " / 3");
}
assert.equal(get("p")[0].children, topicCopy.sr[3]);
listeners.get("keydown")({ key: "Escape", preventDefault() {} });
get = render(items);
assert.equal(focused, "button");
assert.equal(get("button")[0]["aria-expanded"], false);
assert.equal(get("input")[0].value, "");
assert.equal(listeners.has("keydown"), false);
assert.equal(get("a").length, items.length);
console.log("Topic directory passed: localized covers, fallback links, search, empty results, Escape, focus and no autoplay.");
