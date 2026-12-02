import { test, expect } from "@playwright/test";
import { watch } from "./helpers";

const stage = ".config-stage";
const base = ".config-stage img.config-img:not(.config-over)";

test.describe("configurator (real state, real images)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.locator("#configurator").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
  });

  test("paint and wheel change the rendered image and the summary", async ({ page }) => {
    const w = watch(page);
    await expect(page.locator(base)).toHaveAttribute("src", /front-three\/obsidian-forged\.webp/);
    await page.getByLabel("Deep Crimson").check({ force: true });
    await expect(page.locator(base)).toHaveAttribute("src", /front-three\/crimson-forged\.webp/, { timeout: 4000 });
    await page.getByLabel("Machined titanium").check({ force: true });
    await expect(page.locator(base)).toHaveAttribute("src", /front-three\/crimson-machined\.webp/, { timeout: 4000 });
    await expect(page.locator(".sum-line")).toContainText("Deep Crimson");
    await expect(page.locator(".sum-line")).toContainText("Machined titanium");
    expect(w.errors).toEqual([]);
  });

  test("keyboard: radio by keyboard, stage by ArrowRight", async ({ page }) => {
    await page.getByLabel("Satin Titanium").focus();
    await page.keyboard.press("Space");
    await expect(page.locator(base)).toHaveAttribute("src", /titanium-forged/, { timeout: 4000 });
    await page.locator(stage).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(base)).toHaveAttribute("src", /side\/titanium-forged/, { timeout: 4000 });
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(base)).toHaveAttribute("src", /rear-three\/titanium-forged/, { timeout: 4000 });
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(base)).toHaveAttribute("src", /front-three\/titanium-forged/, { timeout: 4000 });
  });

  test("view buttons work and reset restores defaults", async ({ page }) => {
    await page.getByRole("button", { name: "Next view" }).click();
    await expect(page.locator(base)).toHaveAttribute("src", /side\//, { timeout: 4000 });
    await page.getByLabel("Deep Crimson").check({ force: true });
    await expect(page.locator(base)).toHaveAttribute("src", /side\/crimson/, { timeout: 4000 });
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.locator(base)).toHaveAttribute("src", /front-three\/obsidian-forged/, { timeout: 4000 });
    await expect(page.getByRole("button", { name: "Reset" })).toBeDisabled();
  });

  test("selection persists for the session (reload)", async ({ page }) => {
    await page.getByLabel("Deep Crimson").check({ force: true });
    await expect(page.locator(base)).toHaveAttribute("src", /crimson/, { timeout: 4000 });
    await page.reload();
    await page.locator("#configurator").scrollIntoViewIfNeeded();
    await expect(page.locator(base)).toHaveAttribute("src", /crimson-forged/, { timeout: 5000 });
    await expect(page.getByLabel("Deep Crimson")).toBeChecked();
  });

  test("hostile storage value falls back to defaults per field", async ({ page }) => {
    await page.evaluate(() => sessionStorage.setItem("noir.config.v1", JSON.stringify({ angle: "<script>", paint: "crimson", wheel: 9 })));
    await page.reload();
    await page.locator("#configurator").scrollIntoViewIfNeeded();
    await expect(page.locator(base)).toHaveAttribute("src", /front-three\/crimson-forged/, { timeout: 5000 });
  });

  test("failed image shows an alert, rolls back and offers retry", async ({ page }) => {
    // register the failure before the preloader can cache the file, then reload
    await page.route("**/configurator/front-three/titanium-forged.webp", (r) => r.abort());
    await page.reload();
    await page.locator("#configurator").scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.getByLabel("Satin Titanium").click({ force: true }); // rolls back, so check() would (rightly) complain
    await expect(page.getByRole("alert").filter({ hasText: "Couldn’t load" })).toBeVisible();
    await expect(page.locator(base)).toHaveAttribute("src", /obsidian-forged/);
    await expect(page.getByLabel("Obsidian Graphite")).toBeChecked();
    await page.unroute("**/configurator/front-three/titanium-forged.webp");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.locator(base)).toHaveAttribute("src", /titanium-forged/, { timeout: 5000 });
  });

  test("swipe/drag on the stage changes view", async ({ page }) => {
    const box = (await page.locator(stage).boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.52, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator(base)).toHaveAttribute("src", /side\//, { timeout: 4000 });
  });
});

test.describe("reservation demo form", () => {
  test("validates, announces errors, succeeds without any network write", async ({ page }) => {
    const writes: string[] = [];
    page.on("request", (r) => r.method() !== "GET" && writes.push(r.url()));
    await page.goto("/");
    await page.locator("#reserve-open").evaluate((el) => (el as HTMLElement).click());
    const dlg = page.getByRole("dialog");
    await expect(dlg).toBeVisible();
    await expect(dlg).toContainText("Demonstration only");
    await dlg.getByRole("button", { name: /submit/i }).click();
    await expect(dlg.getByRole("alert").first()).toContainText("fix 4 fields");
    await expect(dlg.locator("#f-name")).toBeFocused();
    await dlg.locator("#f-name").fill("Ada Lovelace");
    await dlg.locator("#f-email").fill("not-an-email");
    await dlg.locator("#f-country").selectOption("Argentina");
    await dlg.locator("#f-consent").check();
    await dlg.getByRole("button", { name: /submit/i }).click();
    await expect(dlg.locator("#e-email")).toContainText("valid email");
    await dlg.locator("#f-email").fill("ada@example.com");
    await dlg.getByRole("button", { name: /submit/i }).click();
    await expect(dlg).toContainText("Nothing was transmitted");
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    expect(writes).toEqual([]);
  });
});
