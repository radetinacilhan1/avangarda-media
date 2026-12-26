// Run the actual component against a controlled clock, without a running server.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const vm = require("node:vm");
const fileName = require.resolve("../src/components/header-clock.tsx");
const code = ts.transpileModule(fs.readFileSync(fileName, "utf8"), {
  fileName, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX }
}).outputText;

const previousZone = process.env.TZ;
try {
  for (const lang of ["sr", "en", "es", "de", "tr", "ar", "fr", "el"]) {
    let state, effect, task;
    let now = Date.parse("2026-12-25T20:59:59.950Z");
    const window = new EventTarget();
    const document = new EventTarget();
    window.setTimeout = (run, delay) => {
      assert.equal(task, undefined, "only one scheduled update");
      return task = { run, delay };
    };
    window.clearTimeout = timer => { if (timer === task) task = undefined; };
    const react = {
      useEffect: fn => { effect = fn; },
      useState: initial => [state ?? initial, next => { state = next; }],
    };
    const exports = {};
    vm.runInNewContext(code, { exports, window, document, Intl, Date: { now: () => now },
      require: id => id === "react" ? react : id.endsWith(".css") ? { default: {} } : require(id),
    });
    const view = () => Array.from(exports.HeaderClock({ lang }).props.children, node => node.props.children);
    assert.equal(view()[1], "--:--");
    process.env.TZ = "Asia/Riyadh";
    const cleanup = effect();
    assert.equal(task.delay, 50);
    if (lang === "sr") assert.deepEqual(view(), ["Rijad", "23:59"]);
    now += task.delay;
    task.run();
    assert.equal(task.delay, 60_000);
    const expected = () => new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
    assert.equal(view()[1], expected());
    if (lang === "sr") assert.deepEqual(view(), ["Rijad", "00:00"]);

    document.hidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
    assert.equal(task, undefined);
    now += 10 * 60_000;
    process.env.TZ = "Europe/Belgrade";
    document.hidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
    assert.equal(view()[1], expected());
    if (lang === "sr") assert.deepEqual(view(), ["Beograd", "22:10"]);
    for (const [event, zone] of [["pageshow", "America/New_York"], ["focus", "Asia/Kathmandu"]]) {
      process.env.TZ = zone;
      window.dispatchEvent(new Event(event));
      assert.equal(view()[1], expected());
    }
    cleanup();
    window.dispatchEvent(new Event("focus"));
    assert.equal(task, undefined, "no timer after unmount");
  }
} finally {
  if (previousZone) process.env.TZ = previousZone;
  else delete process.env.TZ;
}
console.log("Local clock OK in eight languages, minute rollover, midnight, four zones, visibility, focus and history restore.");
