/* Offline responsive fit checks: node apps/web/tests/site-header-sizing.cjs */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const filename = path.resolve(__dirname, "../src/components/site-header-sizing.ts");
const moduleShim = { exports: {} };
vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { module: moduleShim, exports: moduleShim.exports }, { filename });
const fits = moduleShim.exports.desktopHeaderFits;
assert.equal(fits({ available: 970, navigation: 687.325, search: 254, gap: 14 }), true, "the observed Spanish desktop row has room for complete controls");
assert.equal(fits({ available: 850, navigation: 687.325, search: 254, gap: 14 }), false, "narrower layouts must move the entire nav, rather than wrap search alone");
assert.equal(fits({ available: 957, navigation: 687.325, search: 254, gap: 14 }), false, "fractional rounding needs spare space");
for (const navigation of [530, 575, 610, 650, 687.325, 715, 740, 780]) {
  assert.equal(fits({ available: navigation + 300, navigation, search: 275, gap: 14 }), true);
  assert.equal(fits({ available: navigation + 250, navigation, search: 275, gap: 14 }), false);
}
assert.equal(fits({ available: NaN, navigation: 600, search: 260, gap: 14 }), false);
assert.equal(fits({ available: 0, navigation: 600, search: 260, gap: 14 }), false);
assert.equal(fits({ available: 1000, navigation: 600, search: 260, gap: -14 }), false);
const boundary = { navigation: 600, search: 260, gap: 14 };
assert.equal(fits({ ...boundary, available: 877, wasCompact: false }), true);
assert.equal(fits({ ...boundary, available: 877, wasCompact: true }), false, "small measurement noise cannot repeatedly re-enter the inline layout");
assert.equal(fits({ ...boundary, available: 880, wasCompact: true }), true, "a real increase in available width restores the inline layout");

// Exercise the real component's ResizeObserver/font/language lifecycle with
// intrinsic dimensions; no browser/CMS access is needed for these checks.
let cursor = 0, dirty = true, tree, pending = [], renderCount = 0;
const slots = [], windowEvents = new Map(), fontEvents = new Map(), observers = [], frames = new Map();
let nextFrame = 0, desktop = true, fontReady;
const inner = { clientWidth: 1366, css: { columnGap: "22px", gridTemplateColumns: "248px 1096px" }, style: { setProperty() {} } };
const items = Array.from({ length: 6 }, () => ({ width: 100, getBoundingClientRect() { return { width: this.width }; } }));
const nav = { children: items, css: { columnGap: "4px", paddingInlineStart: "6px", paddingInlineEnd: "6px", borderInlineStartWidth: "1px", borderInlineEndWidth: "1px" } };
const button = { width: 100, getBoundingClientRect() { return { width: this.width }; } };
const search = { css: { columnGap: "10px" }, querySelector: () => button };
const bottomline = { css: { columnGap: "14px" } };
inner.querySelector = (selector) => selector === "[data-desktop-nav]" ? nav : selector === ".header-search" ? search : bottomline;
const document = { documentElement: { css: { fontSize: "16px" } }, fonts: {
  addEventListener(name, callback) { fontEvents.set(name, callback); },
  removeEventListener(name) { fontEvents.delete(name); },
  ready: { then(callback) { fontReady = callback; } },
} };
const react = {
  useRef(initial) { return slots[cursor++] ??= { current: initial }; },
  useState(initial) { const index = cursor++; slots[index] ??= { value: initial }; return [slots[index].value, (next) => {
    const value = typeof next === "function" ? next(slots[index].value) : next;
    if (slots[index].value !== value) { slots[index].value = value; dirty = true; }
  }]; },
  useEffect(effect, deps) { const index = cursor++, previous = slots[index]; if (!previous || deps.some((value, i) => value !== previous.deps[i])) pending.push(() => {
    previous?.cleanup?.(); slots[index] = { deps, cleanup: effect() };
  }); },
};
class ResizeObserver {
  constructor(callback) { this.callback = callback; this.observed = new Set(); observers.push(this); }
  observe(element) { this.observed.add(element); }
  disconnect() { this.observed.clear(); }
}
const window = { matchMedia: () => ({ matches: desktop }),
  addEventListener(name, callback) { windowEvents.set(name, callback); },
  removeEventListener(name) { windowEvents.delete(name); },
};
const requestFrame = (callback) => { const id = ++nextFrame; frames.set(id, callback); return id; };
const cancelFrame = (id) => frames.delete(id);
const layoutSource = ts.transpileModule(fs.readFileSync(path.resolve(__dirname, "../src/components/site-header-layout.tsx"), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const layoutModule = { exports: {} };
new Function("require", "module", "exports", "window", "document", "getComputedStyle", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", layoutSource)(
  (name) => name === "react" ? react : name === "react/jsx-runtime" ? { jsx: (type, props) => ({ type, props }) }
    : name === "./site-header-sizing" ? moduleShim.exports : { default: { inner: "inner" } },
  layoutModule, layoutModule.exports, window, document, (element) => element.css ?? {}, ResizeObserver, requestFrame, cancelFrame);
let children = "sr";
function flush() {
  let iterations = 0;
  while (dirty || frames.size) {
    assert.ok(++iterations < 15, "header resize measurements converge instead of oscillating");
    while (frames.size) { const [id, callback] = frames.entries().next().value; frames.delete(id); callback(); }
    if (dirty) { dirty = false; cursor = 0; pending = []; renderCount++; tree = layoutModule.exports.SiteHeaderLayout({ children }); tree.props.ref.current = inner; pending.forEach((effect) => effect()); }
  }
}
flush();
assert.equal(tree.props["data-header-compact"], "false");
inner.clientWidth = 1100; windowEvents.get("resize")(); flush();
assert.equal(tree.props["data-header-compact"], "true");
const unchangedCount = renderCount;
for (let i = 0; i < 10; i++) { observers.at(-1).callback(); flush(); }
assert.equal(renderCount, unchangedCount, "changing to full-width compact bottomline cannot change the measured inline budget");
inner.clientWidth = 1366; windowEvents.get("resize")(); flush();
assert.equal(tree.props["data-header-compact"], "false");
items.forEach((item) => { item.width = 150; }); fontEvents.get("loadingdone")(); flush();
assert.equal(tree.props["data-header-compact"], "true", "late font widths update the fit decision");
items.forEach((item) => { item.width = 100; }); children = "ar"; dirty = true; flush();
assert.equal(tree.props["data-header-compact"], "false", "new language children refresh intrinsic measurements");
assert.equal(observers[0].observed.size, 0, "previous language observer is cleaned up");
desktop = false; inner.clientWidth = 390; windowEvents.get("resize")(); flush();
assert.equal(tree.props["data-header-compact"], "false", "the existing mobile CSS/menu owns phone layouts");
slots.forEach((slot) => slot?.cleanup?.()); fontReady();
assert.equal(frames.size, 0, "a font promise resolving after unmount cannot schedule work");
assert.equal(windowEvents.size, 0); assert.equal(fontEvents.size, 0); assert.equal(observers.at(-1).observed.size, 0);
console.log("site-header-sizing: intrinsic whole-control fit, fractional-width hysteresis, resize convergence, late fonts, language changes and lifecycle cleanup passed");

// Optional local regression with real fonts, localized menus and responsive CSS.
// HEADER_PORT=3000 node tests/site-header-sizing.cjs --browser
async function verifyRenderedHeaders() {
  const { chromium } = require("playwright");
  const port = Number(process.env.HEADER_PORT || 3000);
  const origin = new URL("http://127.0.0.1:" + port).origin;
  const browser = await chromium.launch({ channel: process.env.HEADER_BROWSER, headless: true });
  try {
    // 125% Windows display scaling and 125% page zoom on a 1920px screen.
    const localOnly = route =>
      new URL(route.request().url()).origin === origin && route.request().method() === "GET"
        ? route.continue() : route.abort();
    const page = await browser.newPage({ deviceScaleFactor: 1.25 ** 2, reducedMotion: "reduce" });
    await page.route("**/*", localOnly);
    await page.addInitScript(() => {
      if (window.self === window.top && location.protocol === "http:") sessionStorage.setItem("avangarda-intro-seen", "true");
    });
    for (const lang of ["es", "sr", "ar", "en", "de", "fr", "el", "tr"]) {
      await page.setViewportSize({ width: 1216, height: 700 });
      const response = await page.goto(origin + "/" + lang, { waitUntil: "load", timeout: 90000 });
      assert.equal(response.status(), 200, lang);
      const header = page.locator(".site-header");
      const toggle = header.locator("[data-search-toggle]");
      await toggle.waitFor({ timeout: 15000 });
      await page.evaluate(() => document.fonts.ready);
      assert.deepEqual(await header.locator(".brand-lockup text").allTextContents(),
        ["AVANGARDA", "HUMAN RIGHTS", "RAW AND REAL"]);
      assert.equal(await header.locator(".brand-lockup").getAttribute("href"), "/" + lang);
      assert.equal(await header.locator('a[href="/' + lang + '/podrzi"]').count(), 1);
      assert.equal(await header.locator('[data-nav-toggle]').count(), 3);
      for (const width of [1519, 1440, 1280, 1216, 1141, 1024, 971, 769, 768, 430, 390, 320, 1216]) {
        await page.setViewportSize({ width, height: 760 });
        await page.evaluate(() => new Promise(resolve =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))));
        const result = await header.evaluate((root, width) => {
          const rect = selector => root.querySelector(selector).getBoundingClientRect();
          const logo = rect(".brand-lockup svg");
          const menu = rect(".mobile-header-action--menu");
          const nav = rect("[data-desktop-nav]");
          const field = rect('input[type="search"]');
          const search = rect("[data-search-toggle]");
          const overlaps = (a, b) => Math.min(a.right, b.right) > Math.max(a.left, b.left)
            && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
          if (root.scrollWidth > root.clientWidth + 1 || logo.width <= 0) return "header overflow or missing brand";
          if (width <= 768) {
            if (nav.width || search.width || !menu.width || overlaps(logo, menu)) return "mobile controls overlap";
          } else {
            if (!nav.width || field.width || !search.width || menu.width) return "missing desktop control";
            if (overlaps(logo, nav) || overlaps(nav, search) || overlaps(logo, search)) return "desktop overlap";
            if (width >= 1216) {
              const centers = [logo, search, ...Array.from(root.querySelectorAll("[data-nav-key]"), n => n.getBoundingClientRect())]
                .map(box => box.top + box.height / 2);
              if (Math.max(...centers) - Math.min(...centers) > 2) return "desktop row wrapped";
            }
          }
          return "OK";
        }, width);
        assert.equal(result, "OK", lang + " at " + width + "px — " + result);
      }
      const menus = header.locator('button[aria-haspopup="menu"]');
      assert.equal(await menus.count(), 2);
      for (const [trigger, selector, count] of [
        [menus.first(), '[role="menuitem"]', 8],
        [menus.last(), '[role="menuitemradio"]', 4],
        [header.locator('[data-nav-toggle]').first(), '[data-nav-key="news"] [data-nav-child]', 3],
        [toggle, 'input[type="search"]', 1],
      ]) {
        await trigger.click();
        const controls = header.locator(selector);
        await controls.first().waitFor({ state: "visible", timeout: 10000 });
        assert.equal(await controls.count(), count);
        if (trigger === toggle) {
          assert(await controls.first().evaluate(node => node === node.ownerDocument.activeElement));
          assert.deepEqual(await controls.first().evaluate(node =>
            [node.form.getAttribute("action"), node.form.method, node.form.elements.lang.value, node.name]),
            ["/search", "get", lang, "q"]);
        } else {
          await controls.last().focus();
        }
        await page.keyboard.press("Escape");
        await controls.first().waitFor({ state: "hidden" });
        assert(await trigger.evaluate(node => node === node.ownerDocument.activeElement), "Escape returns focus");
      }
      console.log("Header OK", lang);
    }
    const firstPaint = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 1216, height: 700 } });
    await firstPaint.route("**/*", localOnly);
    await firstPaint.goto(origin + "/es");
    const brand = await firstPaint.locator(".brand-lockup svg").boundingBox();
    const navigation = await firstPaint.locator("[data-desktop-nav]").boundingBox();
    assert.ok(Math.abs(brand.y + brand.height / 2 - navigation.y - navigation.height / 2) < 2,
      "Spanish header must not render below the brand even before hydration");
    console.log("Header browser checks passed at twelve widths, eight languages and 125% zoom equivalent, including menus, search and Escape.");
  } finally { await browser.close(); }
}
if (process.argv.includes("--browser")) verifyRenderedHeaders().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
