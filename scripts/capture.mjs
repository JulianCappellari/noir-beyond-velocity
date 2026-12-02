// Visual QA capture: node scripts/capture.mjs [label] [width] [height] [reduced]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const label = process.argv[2] ?? "desktop";
const width = Number(process.argv[3] ?? 1440);
const height = Number(process.argv[4] ?? 900);
const reduced = process.argv[5] === "reduced";
const only = process.argv[6]; // optional chapter filter
const out = `docs/visual-review/${label}`;
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference", deviceScaleFactor: 1, hasTouch: width < 800 });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto("http://localhost:3100/", { waitUntil: "load" });
await page.waitForTimeout(reduced ? 800 : 6200); // let the hero intro finish

const shot = async (name) => { await page.waitForTimeout(450); await page.screenshot({ path: `${out}/${name}.png` }); };
const info = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, cinema: document.documentElement.classList.contains("cinema") }));
console.log(label, info);

await shot("00-hero-intro-end");
if (!reduced) {
  const spans = await page.evaluate(() => {
    const ST = window.ScrollTrigger;
    return null;
  });
}
// scroll positions by chapter, using pin-spacers' geometry
const chapters = await page.evaluate(() => ["awakening","sculpted","performance","cockpit","engineering","configurator","statement"].map((id) => {
  const el = document.getElementById(id); const host = el.parentElement.classList.contains("pin-spacer") ? el.parentElement : el;
  const top = host.getBoundingClientRect().top + scrollY; return { id, top, h: host.getBoundingClientRect().height };
}));
console.log(JSON.stringify(chapters));
const fracs = reduced ? [0, 0.5] : [0.05, 0.2, 0.4, 0.6, 0.8, 0.95];
for (const c of chapters) {
  if (only && c.id !== only) continue;
  const span = Math.max(0, c.h - height);
  for (const f of (c.id === "configurator" || reduced ? [0, 0.5] : fracs)) {
    const y = Math.round(c.top + (c.id === "configurator" || reduced ? c.h * f : span * f));
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(700);
    await shot(`${c.id}-${String(Math.round(f * 100)).padStart(3, "0")}`);
  }
}
console.log("console errors:", errors.length ? errors : "none");
await browser.close();
