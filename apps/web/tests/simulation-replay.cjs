const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const paths = require("./simulation-paths.json");

// Exercise the same rules, localization, guards and replay as the browser, without a DOM.
const cache = new Map();
const src = path.resolve(__dirname, "../src");
function load(name, base = src) {
  const file = name.startsWith("@/") ? path.resolve(src, name.slice(2)) : path.resolve(base, name);
  if (cache.has(file)) return cache.get(file);
  if (file.endsWith(".json")) return require(file);
  const body = fs.readFileSync(file + ".ts", "utf8");
  const out = ts.transpileModule(body, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
    },
  }).outputText;
  const exp = {};
  cache.set(file, exp);
  new Function("exports", "require", out)(exp, (id) => load(id, path.dirname(file)));
  return exp;
}
const { newRun, replay, fork, compare, loadBook } = load("lib/simulation");
const factories = {
  moc: load("lib/simulation-power").createPower,
  "neutralni-covek": load("lib/simulation-neutral").createNeutral,
  cekaonica: load("lib/simulation-waiting").createWaiting,
  algoritam: load("lib/simulation-algorithm").createAlgorithm,
  rogozna: load("lib/simulation-rogozna").createRogozna,
};
let branches = 0,
  runs = 0,
  moves = 0;
for (const lang of ["sr", "en", "tr", "fr", "de", "es", "el", "ar"]) {
  for (const p of paths) {
    const factory = factories[p.game];
    const run = {
      ...newRun(),
      started: true,
      done: true,
      caseIndex: p.caseIndex ?? 0,
      moves: p.steps.map(([decision, choice]) => ({ decision, choice })),
    };
    const original = replay(factory, lang, run);
    const label = [lang, p.game, p.expected].join(" ");
    assert.equal(original.result.id, p.expected, label);
    assert.ok(original.result.title && original.result.text.every(Boolean), label);
    for (const [i, [decision, choice, offered, blocked, after]] of p.steps.entries()) {
      const e = original.entries[i];
      assert.equal(e.question.id, decision);
      assert.equal(e.choice.id, choice);
      assert.ok(e.reaction.filter(Boolean).length && e.question.prompt && e.choice.label, label);
      assert.equal(e.question.choices.map((c) => c.id).join(" "), offered, label);
      assert.equal(
        e.question.choices
          .filter((c) => c.locked)
          .map((c) => c.id)
          .join(" "),
        blocked,
        label
      );
      assert.deepEqual(
        e.after.slice(0, after.length).map((m) => m.value),
        after,
        label
      );
      assert.ok(
        e.after.every((m) => m.label && Number.isFinite(m.value)),
        label
      );
      moves++;
    }
    const book = loadBook(JSON.stringify({ current: run }), factory, lang);
    assert.deepEqual(book.current, run);
    assert.equal(compare(book.current, run), -1);
    assert.deepEqual(replay(factory, lang, book.current).entries, original.entries);
    for (const i of [0, p.game === "moc" ? 5 : Math.floor(run.moves.length / 2), run.moves.length - 1]) {
      const branch = fork(book, i);
      assert.deepEqual(branch.previous, run);
      assert.equal(branch.current.done, false);
      const restored = replay(factory, lang, branch.current);
      assert.deepEqual(restored.entries, original.entries.slice(0, i));
      assert.deepEqual(restored.meters, original.entries[i].before);
      assert.deepEqual(restored.question, original.entries[i].question);
      const other = restored.question.choices.find((c) => !c.locked && c.id !== run.moves[i].choice);
      assert.ok(other, label);
      const step = (choice) => ({
        ...branch.current,
        moves: [...branch.current.moves, { decision: restored.question.id, choice }],
      });
      assert.throws(() => replay(factory, lang, step("not-allowed")));
      for (const locked of restored.question.choices.filter((c) => c.locked))
        assert.throws(() => replay(factory, lang, step(locked.id)));
      assert.equal(replay(factory, lang, step(other.id)).entries.length, i + 1);
      assert.deepEqual(replay(factory, lang, step(run.moves[i].choice)).entries.at(-1), original.entries[i]);
      if (p.game === "rogozna") assert.equal(restored.scene.visits.length, i);
      branches++;
    }
    if (p.game === "cekaonica") assert.equal(compare(run, { ...run, caseIndex: run.caseIndex + 1 }), undefined);
    runs++;
  }
}
assert.equal(runs, 184);
console.log("PASS", runs, "runs,", moves, "moves,", branches, "alternative branches and restorations");
