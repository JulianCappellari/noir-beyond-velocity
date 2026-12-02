/** Pure configurator model — 3 angles × 3 paints × 2 wheels = 18 real renders (Codex matrix). */
export const ANGLES = ["front-three", "side", "rear-three"] as const;
export const PAINTS = ["obsidian", "titanium", "crimson"] as const;
export const WHEELS = ["forged", "machined"] as const;

export type Angle = (typeof ANGLES)[number];
export type Paint = (typeof PAINTS)[number];
export type Wheel = (typeof WHEELS)[number];
export type Config = { angle: Angle; paint: Paint; wheel: Wheel };

export const DEFAULT_CONFIG: Config = { angle: "front-three", paint: "obsidian", wheel: "forged" };

export const LABELS = {
  angle: { "front-three": "Front ¾", side: "Left profile", "rear-three": "Rear ¾" },
  paint: { obsidian: "Obsidian Graphite", titanium: "Satin Titanium", crimson: "Deep Crimson" },
  wheel: { forged: "Forged graphite", machined: "Machined titanium" },
} as const;

export const SWATCH: Record<Paint, string> = { obsidian: "#2a2d33", titanium: "#8d95a1", crimson: "#861c2d" };

export const configUrl = (c: Config) => `/assets/noir/configurator/${c.angle}/${c.paint}-${c.wheel}.webp`;

export const allUrls = (): string[] =>
  ANGLES.flatMap((angle) => PAINTS.flatMap((paint) => WHEELS.map((wheel) => configUrl({ angle, paint, wheel }))));

const isIn = <T extends readonly string[]>(arr: T, v: unknown): v is T[number] => typeof v === "string" && (arr as readonly string[]).includes(v);

/** Validates untrusted input (sessionStorage) and falls back to defaults per field. */
export function sanitize(input: unknown): Config {
  const o = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  return {
    angle: isIn(ANGLES, o.angle) ? o.angle : DEFAULT_CONFIG.angle,
    paint: isIn(PAINTS, o.paint) ? o.paint : DEFAULT_CONFIG.paint,
    wheel: isIn(WHEELS, o.wheel) ? o.wheel : DEFAULT_CONFIG.wheel,
  };
}

/** Steps through a list with wrap-around (keyboard / swipe / buttons). */
export function step<T extends string>(list: readonly T[], current: T, delta: number): T {
  const i = list.indexOf(current);
  return list[(i + delta + list.length * 4) % list.length];
}

export const isDefault = (c: Config) => c.angle === DEFAULT_CONFIG.angle && c.paint === DEFAULT_CONFIG.paint && c.wheel === DEFAULT_CONFIG.wheel;
export const describe = (c: Config) => `${LABELS.paint[c.paint]} · ${LABELS.wheel[c.wheel]} wheels · ${LABELS.angle[c.angle]}`;
export const STORAGE_KEY = "noir.config.v1";
