// Mobile audit: iPhone-like emulation, 8 progress samples per chapter → docs/visual-review/mobile-audit/
import { chromium, devices } from "@playwright/test";
import { mkdirSync } from "node:fs";
const url = process.argv[2] ?? "http://localhost:3100/";
const out = "docs/visual-review/mobile-audit"; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"] });
const d = devices["iPhone 14"];
const ctx = await b.newContext({ ...d, deviceScaleFactor: 1 });
const p = await ctx.newPage(); const errs = [];
p.on("console", m => m.type()==="error" && errs.push(m.text())); p.on("pageerror", e => errs.push(String(e)));
await p.goto(url, { waitUntil: "load" }); await p.waitForTimeout(6500);
const ch = await p.evaluate(() => ["awakening","sculpted","performance","cockpit","engineering","configurator","statement"].map(id => { const el = document.getElementById(id); const r = el.getBoundingClientRect(); return { id, top: r.top + scrollY, h: r.height }; }));
const H = d.viewport.height;
const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
console.log("horizontal overflow px:", overflow);
for (const c of ch) {
  const fr = c.id === "configurator" ? [0, 0.25, 0.5, 0.75, 1] : [0.03, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 0.97];
  let i = 0;
  for (const f of fr) {
    const y = c.id === "configurator" ? c.top + (c.h - H) * f : c.top + (c.h - H) * f;
    await p.evaluate(y => window.scrollTo(0, y), Math.max(0, y)); await p.waitForTimeout(900);
    await p.screenshot({ path: `${out}/${c.id}-${i++}.png` });
  }
}
console.log("errors:", errs.length ? errs : "none");
await b.close();
