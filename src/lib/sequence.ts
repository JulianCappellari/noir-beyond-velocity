/** Maps a 0..1 progress to a pair of frame indexes and a blend factor. */
export function framePair(progress: number, count: number): { a: number; b: number; t: number } {
  const p = Math.min(1, Math.max(0, progress));
  if (count <= 1) return { a: 0, b: 0, t: 0 };
  const f = p * (count - 1);
  const a = Math.min(count - 1, Math.floor(f));
  const b = Math.min(count - 1, a + 1);
  return { a, b, t: f - a };
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
/** Remaps progress inside [from,to] to 0..1. */
export const range = (p: number, from: number, to: number) => clamp01((p - from) / (to - from));
/** Fictional speed readout as a function of 0..1 progress. */
export function speedAt(p: number, top = 320): number {
  const x = clamp01(p);
  const eased = 1 - Math.pow(1 - x, 2.4);
  return Math.round(eased * top);
}
