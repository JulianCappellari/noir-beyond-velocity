// Captures interaction + fallback states: configurator variants, dialog, menu, no-WebGL, no-JS, reduced motion.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const out = "docs/visual-review/states";
mkdirSync(out, { recursive: true });
const args = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ channel: "chrome", args });

async function withPage(opts, fn) {
  const ctx = await browser.newContext({ deviceScaleFactor: 1, ...opts });
  const page = await ctx.newPage();
  await fn(page);
  await ctx.close();
}
const toId = (page, id, off = 0) => page.evaluate(([id, off]) => { const el = document.getElementById(id); const host = el.parentElement.classList.contains("pin-spacer") ? el.parentElement : el; window.scrollTo(0, host.getBoundingClientRect().top + scrollY + off); }, [id, off]);

// configurator desktop
await withPage({ viewport: { width: 1440, height: 900 } }, async (page) => {
  await page.goto("http://localhost:3100/");
  await page.waitForTimeout(1500);
  await toId(page, "configurator", 160);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/config-1-default.png` });
  await page.getByLabel("Deep Crimson").check({ force: true });
  await page.getByLabel("Machined titanium").check({ force: true });
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${out}/config-2-mid-transition.png` });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/config-3-crimson-machined.png` });
  await page.getByRole("button", { name: "Next view" }).click();
  await page.getByRole("button", { name: "Next view" }).click();
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${out}/config-4-rear.png` });
  await page.getByLabel("Satin Titanium").check({ force: true });
  await page.getByRole("button", { name: "Previous view" }).click();
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${out}/config-5-titanium-side.png` });
  // menu + dialog
  await page.getByRole("button", { name: /chapters/i }).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/menu-open.png` });
  await page.keyboard.press("Escape");
  await toId(page, "statement", 3400);
  await page.waitForTimeout(900);
  await page.locator("#reserve-open").evaluate((e) => e.click());
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: /submit/i }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/dialog-errors.png` });
});

// configurator mobile
await withPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, async (page) => {
  await page.goto("http://localhost:3100/");
  await page.waitForTimeout(1500);
  await toId(page, "configurator", 100);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/config-mobile-1.png` });
  await page.getByLabel("Deep Crimson").check({ force: true });
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${out}/config-mobile-2-crimson.png` });
});

// no WebGL
await withPage({ viewport: { width: 1440, height: 900 } }, async (page) => {
  await page.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : o.call(this, t, ...a); }; });
  await page.goto("http://localhost:3100/");
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/nowebgl-hero.png` });
  await toId(page, "performance", 600);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/nowebgl-performance.png` });
});

// no JS
await withPage({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false }, async (page) => {
  await page.goto("http://localhost:3100/");
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/nojs-hero.png` });
  await page.screenshot({ path: `${out}/nojs-full.png`, fullPage: true });
});

// reduced motion (desktop + mobile) full pages
for (const [n, vp] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
  await withPage({ viewport: vp, reducedMotion: "reduce" }, async (page) => {
    await page.goto("http://localhost:3100/");
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/reduced-${n}-hero.png` });
    await page.screenshot({ path: `${out}/reduced-${n}-full.png`, fullPage: true });
  });
}
// tablet
await withPage({ viewport: { width: 820, height: 1180 }, hasTouch: true }, async (page) => {
  await page.goto("http://localhost:3100/");
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `${out}/tablet-hero.png` });
  for (const [id, off] of [["sculpted", 1600], ["performance", 2600], ["cockpit", 3400], ["engineering", 3400], ["configurator", 120]]) {
    await toId(page, id, off);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/tablet-${id}.png` });
  }
});
await browser.close();
console.log("done");
