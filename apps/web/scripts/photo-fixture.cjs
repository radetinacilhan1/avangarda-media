// Load the real, hook-free image renderer in the existing isolated JSX tests.
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const loaded = new Map();
function load(id) {
  if (!id.startsWith("@/")) return require(id);
  if (loaded.has(id)) return loaded.get(id);
  const fileName = path.join(__dirname, "../src", id.slice(2) + (id.includes("/components/") ? ".tsx" : ".ts"));
  const module = { exports: {} };
  loaded.set(id, module.exports);
  const code = ts.transpileModule(fs.readFileSync(fileName, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    fileName,
  }).outputText;
  new Function("require", "module", "exports", code)(load, module, module.exports);
  return module.exports;
}

const { EditorialPhoto } = load("@/components/editorial-photo");
const jsx = (type, props) => type === EditorialPhoto ? EditorialPhoto(props) : { type, props: props || {} };
module.exports = { load, EditorialPhoto, jsx };
