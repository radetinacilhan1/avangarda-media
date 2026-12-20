/* Offline: node apps/web/tests/reader-cards.cjs. No CMS or vote requests are sent. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const { renderToStaticMarkup } = require("react-dom/server");
const source = path.resolve(__dirname, "../src");
const langs = ["sr", "en", "tr", "fr", "de", "es", "el", "ar"];
const styles = new Proxy({}, { get: (_, key) => String(key) });

function loader(overrides = {}) {
  const cache = new Map();
  return function load(file) {
    if (cache.has(file)) return cache.get(file);
    const module = { exports: {} };
    const code = ts.transpileModule(fs.readFileSync(path.join(source, file), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText;
    vm.runInNewContext(code, {
      module, exports: module.exports, ...overrides,
      require: (name) => name.endsWith(".module.css") ? { __esModule: true, default: styles }
        : name === "react" && overrides.react ? overrides.react
        : name === "@/lib/i18n" ? { withLang: (href, lang) => `/${lang}${href}` }
        : name === "@/lib/strapi" ? { formatDisplayDate: (value) => value }
        : name.startsWith("@/") ? load(`${name.slice(2)}${name.includes("components/") ? ".tsx" : ".ts"}`)
        : require(name),
    }, { filename: file });
    cache.set(file, module.exports);
    return module.exports;
  };
}

const load = loader();
const { isCompactSignalUnit, splitSignalValue, signalNumberFit } = load("lib/signal-value.ts");
const values = {
  sr: "1.107.827 objava", en: "1,107,827 posts", tr: "1.107.827 paylaşım", fr: "1\u202f107\u202f827 publications",
  de: "1.107.827 Veröffentlichungen", es: "1.107.827 publicaciones", el: "1.107.827 αναρτήσεις", ar: "١٬١٠٧٬٨٢٧ منشورات",
};
for (const value of [...Object.values(values), "90,1%", "+2,3 °C", "1 000 000 inhabitants", "−0.0001 ppm"]) {
  const parts = splitSignalValue(value);
  assert(parts, `A numeric prefix should be recognized: ${value}`);
  assert.equal(parts.number + parts.separator + parts.unit, value, "No precision, punctuation, grouping or translation changes");
  assert(Number.parseFloat(signalNumberFit(parts.number)) * Array.from(parts.number).length <= 150.000001);
}
for (const value of ["1–2", "1/3", "1.2e6", "about 1 million", "circa 2026", "", "12:30"]) {
  assert.equal(splitSignalValue(value), null, "Ambiguous/range/scientific/time text must not be reinterpreted as a unit");
}
for (const unit of ["%", "‰", "°C", "°F", "kg", "km²", "m3", "kWh", "MHz", "€", "ppm"]) {
  assert(isCompactSignalUnit(unit), `A compact unit symbol stays joined to its number: ${unit}`);
}
for (const unit of [...Object.values(values).map((value) => splitSignalValue(value).unit), "posts", "haushalte", "kg per capita", "° C", "million", ""]) {
  assert.equal(isCompactSignalUnit(unit), false, `Translated words and composite units retain a separate line: ${unit}`);
}
const { SignalCard } = load("components/signal-card.tsx");
for (const lang of langs) {
  for (const variant of ["homepage", "section", "article"]) {
    const signal = {
      id: "fixture", value: values[lang], title: `Title ${lang}`, description: `Description ${lang}`,
      source: "Official source", sourceUrl: "https://example.test/source", date: "2026-10-01", region: "Region",
      topicLabel: "Topic", href: "/a/context", relatedAnalysis: { slug: "context" }, methodNote: "Method", editorialNote: "Note",
    };
    const element = SignalCard({ signal, lang, variant, ctaLabel: "Context" });
    const html = renderToStaticMarkup(element);
    const valueHtml = html.match(/<div class="signal-card__value value">(.*?)<\/div>/s)[1];
    assert.equal(valueHtml.replace(/<[^>]*>/g, ""), values[lang], "Visible numeric and unit text remains byte-identical");
    assert(html.includes(`Title ${lang}`) && html.includes(`Description ${lang}`));
    assert(html.includes("Official source") && html.includes("2026-10-01"));
    assert.equal((html.match(/href="https:\/\/example.test\/source"/g) || []).length, variant === "section" ? 0 : 1);
    assert.equal((html.match(new RegExp(`href="/${lang}/a/context"`, "g")) || []).length, variant === "article" ? 0 : 1);
    assert(!/<a\s[^>]*>(?:(?!<\/a>).)*<a\s/s.test(html), "Cards do not introduce nested interactive links");
    const top = elements(element, (node) => node.props?.className === "signal-card__topline topline")[0];
    assert.equal(top.props.children.length, 2, "Topic and region always occupy distinct tracks");
    assert.equal(top.props.children[1].props.className, "signal-card__region");
    const valueZone = elements(element, (node) => node.props?.className === "signal-card__value value")[0];
    assert.equal(valueZone.props.children.props.className, "valueContent", "The value has its own size container so card subgrid sizing stays intrinsic");
    const body = elements(element, (node) => node.props?.className === "body")[0];
    assert.equal(body.props.children[0].type, "h3", "The shared top tracks end at each title, while remaining copy flows naturally");
    for (const value of ["90,1%", "+2,3 °C", "42 kg", "١٢٬٣٤٥ %"]) {
      const compact = SignalCard({ signal: { ...signal, value }, lang, variant, ctaLabel: "Context" });
      const displayedValue = elements(compact, (node) => node.props?.className === "signal-card__value value")[0];
      assert.equal(text(displayedValue), value, "The compact layout preserves all number separators, signs and original spaces");
      if (splitSignalValue(value).unit) {
        const number = elements(displayedValue, (node) => node.type === "bdi")[0];
        assert.equal(text(number), value, "Short unit symbols belong to the same unbreakable token as the number");
        assert.equal(elements(displayedValue, (node) => node.props?.className === "unit").length, 0);
      }
    }
  }
}
for (const value of ["1–2", "1.2e6", "about 12345678901234567890 units"]) {
  const html = renderToStaticMarkup(SignalCard({ signal: { value, title: "Title", description: "Copy", source: "Source" }, lang: "en", ctaLabel: "Open" }));
  assert(html.includes("white-space") === false, "Whitespace rules stay in the scoped stylesheet");
  assert(html.includes("<bdi"), "Fallback numeric tokens also stay whole");
}

function elements(node, predicate) {
  if (!node || typeof node !== "object") return [];
  return [ ...(predicate(node) ? [node] : []), ...[].concat(node.props?.children || []).flatMap((child) => Array.isArray(child) ? child.flatMap((item) => elements(item, predicate)) : elements(child, predicate)) ];
}
function text(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node !== "object") return String(node);
  return [].concat(node.props?.children || []).map((item) => Array.isArray(item) ? item.map(text).join("") : text(item)).join("");
}
function questionHarness(storage, fetcher) {
  const state = [];
  let cursor = 0;
  const effects = [];
  const react = {
    useId: () => "daily-question",
    useState(initial) {
      const index = cursor++;
      if (!(index in state)) state[index] = typeof initial === "function" ? initial() : initial;
      return [state[index], value => { state[index] = value; }];
    },
    useRef: (initial) => react.useState({ current: initial })[0],
    useEffect(fn, deps) {
      const index = cursor++;
      const key = JSON.stringify(deps);
      if (state[index]?.key !== key) effects.push(() => {
        state[index]?.cleanup?.();
        state[index] = { key, cleanup: fn() };
      });
    },
  };
  const localStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) };
  const window = { localStorage, addEventListener() {}, removeEventListener() {} };
  const { DailyQuestionCard } = loader({ react, window, AbortController, fetch: fetcher })("components/daily-question-card.tsx");
  return (question, lang) => {
    cursor = 0;
    const poll = DailyQuestionCard({ question, lang });
    const element = poll.type(poll.props);
    effects.splice(0).forEach(fn => fn());
    return element;
  };
}

const { splitPollAnswer, pollTotals, pollMarks, confirmedCounts, voteCountLabel, pollCopy } = load("lib/daily-question.ts");
const options = card => elements(card, node => node.props?.["data-answer"]);
const toggle = card => elements(card, node => node.props?.["aria-controls"])[0];
const response = data => ({ ok: true, json: async () => ({ data }) });
const round = { id: 23, voteRound: 4 };
const key = "avangarda-daily-question-vote:23:4";
const counts = { votesA: 3, votesB: 2 };

async function main() {
  assert.deepEqual({ ...splitPollAnswer("Da, uz nadzor") }, { label: "Da", detail: "uz nadzor" });
  assert.deepEqual({ ...splitPollAnswer("نعم، مع قواعد") }, { label: "نعم", detail: "مع قواعد" });
  assert.equal(splitPollAnswer("E-pošta je privatna").detail, "E-pošta je privatna");
  assert.deepEqual({ ...pollTotals({ votesA: 0, votesB: 0 }) }, { total: 0, percentA: 0, percentB: 0 });
  assert.deepEqual({ ...pollTotals({ votesA: 1, votesB: 7 }) }, { total: 8, percentA: 13, percentB: 87 });
  assert.deepEqual({ ...pollMarks(counts, 200, 5) }, { count: 5, first: 3 });
  for (const width of [230, 320, 390, 760]) {
    const many = { votesA: 700000, votesB: 300000 };
    const marks = pollMarks(many, width, 4);
    assert(Math.abs(marks.first / marks.count - .7) < 1 / marks.count);
    assert(marks.count * 3 + (marks.count - 1) * 4 <= width);
  }
  assert.equal(voteCountLabel("sr", 21), "21 glas");
  assert.equal(voteCountLabel("sr", 23), "23 glasa");
  assert.equal(voteCountLabel("sr", 114), "114 glasova");
  for (const invalid of [null, counts, { id: 18 }, { voteRound: 2 }, { votesB: -1 }, { votesA: null }, { votesB: 1.1 }]) {
    const payload = invalid && invalid !== counts ? { ...round, ...counts, ...invalid } : invalid;
    assert.equal(confirmedCounts(payload, round), null);
  }

  for (const lang of langs) {
    const question = { ...round, ...counts, label: `Question ${lang}`, question: `A long unchanged question ${lang}`,
      answerA: `Long answer A ${lang}`, answerB: `Long answer B ${lang}`, href: "/a/context", ctaLabel: "Context" };
    const previewRequests = [];
    const preview = questionHarness(new Map(), async (url, options) => {
      previewRequests.push(options.method);
      return response({ ...round, votesA: 2, votesB: 3 });
    });
    let card = preview(question, lang);
    assert.equal(text(elements(card, node => node.type === "h3")[0]), question.question);
    assert.equal(elements(card, node => node.type === "a")[0].props.href, `/${lang}/a/context`);
    assert.equal(options(card).length, 2);
    assert.equal(text(toggle(card)), pollCopy[lang].show);
    toggle(card).props.onClick();
    preview(question, lang);
    await new Promise(resolve => setImmediate(resolve));
    card = preview(question, lang);
    assert.deepEqual(previewRequests, ["GET"], "Preview does not cast a vote");
    assert.equal(text(toggle(card)), pollCopy[lang].back);
    assert(text(card).includes("40%") && text(card).includes("60%"));
    toggle(card).props.onClick();
    assert.equal(options(preview(question, lang)).length, 2);

    const empty = questionHarness(new Map(), async () => ({ ok: false }));
    const unanswered = { ...question, votesA: 0, votesB: 0 };
    toggle(empty(unanswered, lang)).props.onClick();
    assert(text(empty(unanswered, lang)).includes(pollCopy[lang].empty));

    for (const [index, choice] of ["A", "B"].entries()) {
      const storage = new Map();
      const requests = [];
      let complete;
      const fetcher = (url, options) => {
        requests.push({ url, options });
        return new Promise(resolve => { complete = resolve; });
      };
      const render = questionHarness(storage, fetcher);
      const buttons = options(render(question, lang));
      assert(buttons.every(button => !button.props.disabled));
      const pending = buttons[index].props.onClick();
      await buttons[1 - index].props.onClick();
      card = render(question, lang);
      assert.equal(card.props["aria-busy"], true);
      assert(elements(card, node => node.type === "button").every(button => button.props.disabled));
      assert.equal(requests.length, 1, "No double submission");
      assert.equal(requests[0].url, "/api/daily-question/vote");
      assert.equal(requests[0].options.method, "POST");
      assert.equal(requests[0].options.body, JSON.stringify({ answer: choice }));
      complete(response({ ...round, votesA: 4 - index, votesB: 2 + index }));
      await pending;
      card = render(question, lang);
      assert.equal(card.props["aria-busy"], false);
      assert.equal(elements(card, node => node.type === "button").length, 0);
      assert.equal(elements(card, node => node.props?.["data-chosen"]).length, 1);
      assert(index ? text(card).includes("50%") : text(card).includes("67%") && text(card).includes("33%"));
      assert(text(card).includes(question.answerA) && text(card).includes(question.answerB));
      assert.equal(storage.get(key), choice);
      const reads = [];
      const revisit = questionHarness(storage, async (_, opts) => { reads.push(opts.method); return response({ ...round, ...counts }); });
      revisit(question, lang);
      const revisited = revisit(question, lang === "ar" ? "en" : "ar");
      assert.equal(elements(revisited, node => node.type === "button").length, 0);
      assert.deepEqual(reads, ["GET"], "Stored votes apply across translations and cannot send a POST");
      const nextRound = questionHarness(storage, fetcher);
      assert.equal(options(nextRound({ ...question, voteRound: 5 }, lang)).length, 2);
    }
    let tried = 0;
    const retryStorage = new Map();
    const retry = questionHarness(retryStorage, async () => {
      tried++;
      if (tried === 1) return { ok: false };
      if (tried === 2) throw new Error("offline");
      if (tried === 3) return response({ ...round, ...counts, voteRound: 2 });
      return response({ ...round, votesA: 4, votesB: 2 });
    });
    for (let i = 0; i < 3; i++) {
      await options(retry(question, lang))[0].props.onClick();
      card = retry(question, lang);
      assert(text(card).includes(pollCopy[lang].error));
      assert(options(card).every(button => !button.props.disabled));
      assert.equal(retryStorage.size, 0);
    }
    await options(retry(question, lang))[0].props.onClick();
    assert.equal(retryStorage.get(key), "A");
    const inactive = questionHarness(new Map(), async () => { tried++; });
    await options(inactive({ ...question, isActive: false }, lang))[0].props.onClick();
    assert.equal(tried, 4, "Inactive questions never send a vote");
  }

  const route = loader({
    process: { env: { STRAPI_URL: "https://cms.example.test" } },
    fetch: async (url, options) => {
      assert.equal(url, "https://cms.example.test/api/daily-question");
      assert.equal(options.cache, "no-store");
      return response({ ...round, ...counts, linkedArticle: { title: "not needed" } });
    },
  })("app/api/daily-question/vote/route.ts");
  const fresh = await route.GET();
  assert.equal(fresh.status, 200);
  assert.deepEqual(await fresh.json(), { data: { ...round, ...counts } });
  console.log("PASS multilingual signal cards and daily poll. Preview, empty and large counts, both votes, read-only refresh, failure, retry, storage, disabled state and round identity checked offline.");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
