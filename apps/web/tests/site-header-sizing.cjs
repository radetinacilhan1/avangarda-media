/* Offline checks for the server-rendered masthead and optional browser layout checks. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const { load } = require("../scripts/photo-fixture.cjs");

function compile(file, dependencies) {
  const fileName = path.resolve(__dirname, "../src", file);
  const code = ts.transpileModule(fs.readFileSync(fileName, "utf8"), {
    fileName, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }
  }).outputText;
  const module = { exports: {} };
  new Function("require", "module", "exports", code)(id => {
    if (id in dependencies) return dependencies[id];
    if (id.startsWith("@/components/")) return new Proxy({}, { get: (_, key) => String(key) });
    if (id.endsWith(".css")) return { default: {}, __esModule: true };
    return load(id);
  }, module, module.exports);
  return module.exports;
}

async function verifySharedHeader() {
  const React = require("react");
  const calls = [];
  const content = compile("lib/header-content.ts", {
    react: { cache: fn => {
      const cache = new Map();
      return lang => {
        if (!cache.has(lang)) cache.set(lang, fn(lang));
        return cache.get(lang);
      };
    } },
    "@/lib/editorial": {
      fetchPublishedArticlesWithSource: async (lang, size, projection) => {
        calls.push([lang, size, projection]);
        const articles = lang === "de" ? [] : [{ id: 7, title: lang, slug: "story", section: "analysis" }];
        return { source: "cms", articles };
      },
      getEditorialBadges: () => [],
    },
    "@/lib/strapi": {
      unwrapStrapiSingle: result => result.data,
      strapiGet: async endpoint => {
        assert.equal(endpoint, "/api/editorial-signal");
        return { data: { text: "„Stav“", text_en: "“Editorial”", isActive: calls.at(-1)?.[0] !== "de" } };
      },
    },
    "@/lib/runtime-content": { isDemoContentEnabled: () => false },
    "@/lib/content": { localizeEditorialSignal: (signal, lang) => ({ ...signal, text: signal["text_" + lang] || signal.text }) },
    "@/lib/fallback-content": {},
  });
  const { SiteHeader } = compile("components/site-header.tsx", {
    "@/lib/header-content": content,
    "@/lib/about": { getAboutNavigationGroup: () => ({ href: "/o-nama", children: [] }) },
    "@/lib/galleries": { getGalleryLabel: () => "Galerije" },
    "@/lib/human-rights": { getHumanRightsLabel: () => "Prava", getLegalCompassLabel: () => "Kompas" },
    "@/lib/interactive": { getInteractiveLabel: () => "Interaktivno" },
    "@/lib/fact-check-copy": { getFactCheckCopy: () => ({ title: "Provera" }) },
    "@/lib/story-map": { getStoryMapLabel: () => "Mapa" },
  });
  const flatten = node => React.isValidElement(node)
    ? [node, ...flatten(node.props.children), ...flatten(node.props.desktopUtility)]
    : Array.isArray(node) ? node.flatMap(flatten) : [];
  await SiteHeader({ lang: "fr", currentPath: "/section/analysis" });
  assert.equal(calls.length, 0, "Inner pages must never fetch the homepage ticker");
  for (const lang of ["sr", "en", "de"]) {
    const data = await content.getHeaderContent(lang);
    for (const currentPath of ["/", "/section/analysis", "/a/story", "/galerije", "/pravni-kompas", "/search"]) {
      const nodes = flatten(await SiteHeader({ lang, currentPath, searchQuery: "Beograd" }));
      const ofType = type => nodes.filter(n => n.type === type);
      for (const name of ["header", "DesktopNavigation", "MastheadSearch", "MobileHeaderMenu", "BrandLockup"]) {
        assert.equal(ofType(name).length, 1, currentPath + " " + name);
      }
      assert.equal(ofType("DesktopNavigation")[0].props.currentPath, currentPath);
      assert.equal(ofType("MastheadSearch")[0].props.query, "Beograd");
      assert.equal(ofType("form").length, 0, "old inline form");
      assert.equal(ofType("bdi")[0]?.props.children, { sr: "Stav", en: "Editorial" }[lang]);
      const strips = ofType("LiveSignalStrip");
      assert.equal(strips.length, currentPath === "/" && lang !== "de" ? 1 : 0);
      if (strips.length) {
        assert.equal(strips[0].props.items, data.ticker);
        assert.equal(data.ticker[0].href, "/" + lang + "/a/story");
      }
    }
    assert.equal(calls.filter(([code]) => code === lang).length, 1);
  }
  console.log("Shared header passed on six routes, including localized and empty editorial feeds.");
}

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
      const quote = await header.locator("p bdi").allTextContents();
      assert.equal(await page.locator(".live-strip").count(), 1);
      const bar = await header.boundingBox();
      const strip = await page.locator(".live-strip").boundingBox();
      assert.ok(Math.abs(strip.y - bar.y - bar.height - 8) < 1);
      await page.goto(origin + "/" + lang + "/section/analysis", { waitUntil: "load", timeout: 90000 });
      await page.waitForFunction(() => {
        const time = document.querySelector(".site-header .header-clock__value")?.textContent;
        return time && time !== "--:--";
      }, null, { timeout: 10000 });
      assert.equal(await header.count(), 1);
      assert.equal(await header.locator(".site-header__signal-line, .header-search").count(), 0);
      assert.equal(await header.locator("[data-nav-key=analysis][data-current=true] a[aria-current=page]").count(), 1);
      assert.deepEqual(await header.locator("p bdi").allTextContents(), quote);
      assert.equal(await page.locator(".live-strip").count(), 0);
      const row = await header.locator("[data-desktop-nav]").boundingBox();
      assert.ok(row.height >= 86 && row.height <= 104);
      console.log("Header OK", lang);
    }
    await page.goto(origin + "/sr/search?q=Beograd#results");
    await page.locator('.site-header button[aria-haspopup="menu"]').first().click();
    assert.equal(await page.locator('.site-header a[hreflang="en"]').getAttribute("href"), "/en/search?q=Beograd#results");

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
verifySharedHeader().then(() => process.argv.includes("--browser") && verifyRenderedHeaders()).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
