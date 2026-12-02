import type { Page } from "@playwright/test";

/** Collects console errors, page errors and requests that leave the origin. */
export function watch(page: Page) {
  const errors: string[] = [];
  const external: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.hostname !== "localhost" && u.protocol.startsWith("http")) external.push(r.url());
  });
  return { errors, external };
}

export const jump = (page: Page, y: number) => page.evaluate((v) => window.scrollTo(0, v), y);
