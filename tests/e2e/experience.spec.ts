import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { watch } from "./helpers";

test.describe("cinematic experience", () => {
  test("boots with cinema class, WebGL hero, 7 chapters, no console errors, no external requests", async ({ page }) => {
    const w = watch(page);
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/cinema/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("NOIR");
    for (const id of ["awakening", "sculpted", "performance", "cockpit", "engineering", "configurator", "statement"]) {
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
    await expect(page.locator("#awakening canvas[data-ready]")).toBeVisible({ timeout: 8000 });
    expect(w.errors).toEqual([]);
    expect(w.external).toEqual([]);
  });

  test("pinned chapters create scroll distance and the chapter indicator follows the scroll", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(1500);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(h).toBeGreaterThan(20000);
    const y = await page.evaluate(() => {
      const el = document.getElementById("cockpit")!;
      const host = el.parentElement!.classList.contains("pin-spacer") ? el.parentElement! : el;
      return host.getBoundingClientRect().top + scrollY + 200;
    });
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(600);
    await expect(page.locator(".header-chapter")).toContainText("The Cockpit");
  });

  test("chapter menu opens and closes with Escape", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /chapters/i }).click();
    await expect(page.locator("#chapter-menu")).toHaveAttribute("data-open", "true");
    await page.keyboard.press("Escape");
    await expect(page.locator("#chapter-menu")).toHaveAttribute("data-open", "false");
  });

  test("skip link is the first focusable element", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: /skip to content/i })).toBeFocused();
  });

  test("motion toggle switches to the static edition and back", async ({ page }) => {
    await page.goto("/");
    const heroCanvas = page.locator("#awakening canvas[data-ready]");
    await expect(heroCanvas).toBeVisible({ timeout: 8000 });
    await page.getByRole("button", { name: /motion/i }).click();
    await expect(page.locator("html")).toHaveClass(/reduced/);
    await expect(page.locator("html")).not.toHaveClass(/cinema/);
    await expect(page.locator("#awakening .cinema-still")).toBeVisible();
    await page.getByRole("button", { name: /motion/i }).click();
    await expect(page.locator("html")).not.toHaveClass(/reduced/);
    await expect(heroCanvas).toBeVisible({ timeout: 8000 });
  });
});

test.describe("accessibility (axe, WCAG 2.2 AA tags)", () => {
  for (const [name, motion] of [["static edition", "reduce"], ["cinema edition", "no-preference"]] as const) {
    test(`no serious/critical violations — ${name}`, async ({ browser }) => {
      const ctx = await browser.newContext({ reducedMotion: motion });
      const page = await ctx.newPage();
      await page.goto("/");
      await page.waitForTimeout(6000);
      const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      const bad = res.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      if (bad.length) console.log(JSON.stringify(bad.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 3).map((n) => n.target) })), null, 1));
      expect(bad).toEqual([]);
      await ctx.close();
    });
  }
});

test.describe("fallbacks", () => {
  test("reduced motion: no pins, static stack, all content reachable", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const w = watch(page);
    await page.goto("/");
    await page.waitForTimeout(1200);
    await expect(page.locator("html")).toHaveClass(/reduced/);
    await expect(page.locator("html")).not.toHaveClass(/cinema/);
    expect(await page.locator(".pin-spacer").count()).toBe(0);
    await expect(page.locator(".hero-beat-static")).toBeVisible();
    await expect(page.locator(".cinema-still").first()).toBeVisible();
    expect(w.errors).toEqual([]);
    await ctx.close();
  });

  test("no WebGL: hero still image stays visible and page works", async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      // @ts-expect-error test stub
      HTMLCanvasElement.prototype.getContext = function (type: string, ...a: unknown[]) {
        return /webgl/.test(type) ? null : orig.call(this, type, ...(a as []));
      };
    });
    const w = watch(page);
    await page.goto("/");
    await page.waitForTimeout(1500);
    await expect(page.locator("#awakening .cinema-still")).toBeVisible();
    await expect(page.locator("html")).not.toHaveClass(/cinema/);
    await expect(page.locator(".hero-reveal").first()).toBeVisible();
    expect(w.errors).toEqual([]);
    await ctx.close();
  });

  test("JavaScript disabled: static edition renders all chapters", async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("NOIR");
    for (const t of ["Sculpted", "Unleash performance", "The cockpit", "Engineering", "Make it", "Beyond"]) {
      await expect(page.getByRole("heading", { level: 2, name: new RegExp(t, "i") })).toHaveCount(1);
    }
    await expect(page.locator("#awakening picture img")).toBeVisible();
    await ctx.close();
  });
});
