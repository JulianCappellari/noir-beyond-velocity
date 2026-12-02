import { describe, expect, it } from "vitest";
import { ANGLES, PAINTS, WHEELS, allUrls, configUrl, DEFAULT_CONFIG, sanitize, step, isDefault } from "@/lib/configurator";
import { framePair, speedAt, range } from "@/lib/sequence";
import { existsSync } from "node:fs";
import { join } from "node:path";

describe("configurator", () => {
  it("resolves 18 unique urls that exist on disk", () => {
    const urls = allUrls();
    expect(urls).toHaveLength(18);
    expect(new Set(urls).size).toBe(18);
    for (const u of urls) expect(existsSync(join(process.cwd(), "public", u)), u).toBe(true);
  });
  it("builds the contract pattern", () => {
    expect(configUrl(DEFAULT_CONFIG)).toBe("/assets/noir/configurator/front-three/obsidian-forged.webp");
  });
  it("sanitizes hostile storage input", () => {
    expect(sanitize(null)).toEqual(DEFAULT_CONFIG);
    expect(sanitize({ angle: "../../etc", paint: "crimson", wheel: 7 })).toEqual({ ...DEFAULT_CONFIG, paint: "crimson" });
    expect(sanitize("string")).toEqual(DEFAULT_CONFIG);
  });
  it("steps with wrap-around", () => {
    expect(step(ANGLES, "rear-three", 1)).toBe("front-three");
    expect(step(PAINTS, "obsidian", -1)).toBe("crimson");
    expect(step(WHEELS, "forged", 1)).toBe("machined");
  });
  it("detects default state", () => {
    expect(isDefault(DEFAULT_CONFIG)).toBe(true);
    expect(isDefault({ ...DEFAULT_CONFIG, wheel: "machined" })).toBe(false);
  });
});

describe("sequence maths", () => {
  it("frame pair clamps and blends", () => {
    expect(framePair(0, 40)).toEqual({ a: 0, b: 1, t: 0 });
    expect(framePair(1, 40).a).toBe(39);
    expect(framePair(2, 40).a).toBe(39);
    expect(framePair(0.5, 3)).toEqual({ a: 1, b: 2, t: 0 });
    expect(framePair(0.25, 3).t).toBeCloseTo(0.5);
  });
  it("speed is monotonic and ends at top speed", () => {
    let prev = -1;
    for (let i = 0; i <= 20; i++) {
      const s = speedAt(i / 20);
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
    expect(speedAt(1)).toBe(320);
    expect(speedAt(0)).toBe(0);
  });
  it("range remaps", () => {
    expect(range(0.5, 0.25, 0.75)).toBe(0.5);
    expect(range(0, 0.25, 0.75)).toBe(0);
  });
});
