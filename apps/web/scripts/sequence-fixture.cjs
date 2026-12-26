"use strict";
// Compile once and inject the same fake browser and React hooks used by each panel.
const fs = require("node:fs");
const ts = require("typescript");
const path = require("node:path");
const code = ts.transpileModule(fs.readFileSync(path.resolve(__dirname, "../src/components/photo-sequence.tsx"), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX }
}).outputText;
module.exports = function sequence(imported, window, document, observer) {
  const mod = { exports: {} };
  new Function("require", "module", "exports", "window", "document", "IntersectionObserver", code)(
    imported, mod, mod.exports, window, document, observer);
  return mod.exports;
};
