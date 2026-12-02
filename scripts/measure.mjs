// Real measurements against the static build served on :3100. Writes docs/perf-results.json.
import { chromium } from "@playwright/test";
import { writeFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const chunks = walk("out/_next/static").filter((f) => /\.(js|css)$/.test(f));
const bundle = { js_raw: 0, js_gzip: 0, css_raw: 0, css_gzip: 0 };
for (const f of chunks) { const b = readFileSync(f); const g = gzipSync(b).length; if (f.endsWith(".js")) { bundle.js_raw += b.length; bundle.js_gzip += g; } else { bundle.css_raw += b.length; bundle.css_gzip += g; } }

const browser = await chromium.launch({ channel: "chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const results = { condition: "Chrome (headless, SwiftShader software WebGL), Windows 11, localhost static server, no network throttling, no GPU", bundle, runs: [] };

for (const [name, vp] of [["desktop 1440x900", { width: 1440, height: 900 }], ["mobile 390x844", { width: 390, height: 844 }]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  let bytes = 0, reqs = 0;
  page.on("response", async (r) => { try { const b = await r.body(); bytes += b.length; reqs++; } catch {} });
  await page.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("http://localhost:3100/", { waitUntil: "load" });
  await page.waitForTimeout(7000);
  const initial = { bytes, reqs };
  const pre = await page.evaluate(() => ({ ...window.__m }));
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType("navigation")[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; });
  // scripted scroll through the whole experience, sampling frame intervals
  const frames = await page.evaluate(async () => {
    const times = []; let last = performance.now(); let run = true;
    const loop = (t) => { times.push(t - last); last = t; if (run) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    const total = document.documentElement.scrollHeight - innerHeight;
    const start = performance.now(); const dur = 38000;
    await new Promise((res) => { const tick = () => { const p = Math.min(1, (performance.now() - start) / dur); scrollTo(0, total * p); p < 1 ? setTimeout(tick, 16) : res(); }; tick(); });
    run = false; return times.slice(2);
  });
  const sorted = [...frames].sort((a, b) => a - b);
  const pct = (q) => Math.round(sorted[Math.floor(sorted.length * q)] * 10) / 10;
  const post = await page.evaluate(() => ({ ...window.__m }));
  const heap = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null));
  results.runs.push({ viewport: name, initialLoad: { transferredKB: Math.round(initial.bytes / 1024), requests: initial.reqs, ...nav }, lcp_ms: Math.round(pre.lcp), cls_initial_load: Math.round(pre.cls * 1000) / 1000, cls_added_during_full_scroll: Math.round((post.cls - pre.cls) * 1000) / 1000, scrollFrames: { count: frames.length, p50_ms: pct(0.5), p95_ms: pct(0.95), p99_ms: pct(0.99), over50ms: frames.filter((f) => f > 50).length }, jsHeapMB: heap, totalTransferredKB_afterFullScroll: Math.round(bytes / 1024) });
  await ctx.close();
}
await browser.close();
writeFileSync("docs/perf-results.json", JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
