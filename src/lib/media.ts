/** Single source of truth for media paths. Mirrors public/assets/noir/media.json (Codex production contract). */
export const BASE = "/assets/noir/";
export const m = (p: string) => BASE + p;

export const media = {
  hero: {
    desktop: m("derived/hero/awakening-1600.webp"),
    desktopSources: [
      { media: "(min-width: 2400px), (min-width: 1600px) and (min-resolution: 2dppx)", src: m("derived/hero/awakening-3840.avif") },
      { media: "(min-width: 1600px), (min-width: 1100px) and (min-resolution: 1.5dppx)", src: m("derived/hero/awakening-2560.avif") },
    ],
    poster: m("hero/awakening-poster.webp"),
    mobile: m("mobile/awakening.webp"),
    mobileSmall: m("mobile/awakening-432.webp"),
    video: m("video/awakening.mp4"),
    mobileVideo: m("video/awakening-mobile.mp4"),
    front: m("hero/frontal.webp"),
  },
  /** Frames derived from the Codex MP4s (every 3rd/4th frame, see docs/MOTION.md). */
  heroFrames: {
    desktop: {
      count: 40,
      stillFromFrame: 35, // The reveal has settled by frame 036.webp.
      url: (i: number) => m(`derived/awakening/${String(i + 1).padStart(3, "0")}.webp`),
    },
    mobile: { count: 30, url: (i: number) => m(`derived/awakening-m/${String(i + 1).padStart(3, "0")}.webp`) },
  },
  speed: {
    profile: m("exterior/profile.webp"),
    details: [
      { id: "headlight", src: m("details/headlight-macro.webp"), w: 1250, h: 938 },
      { id: "aero", src: m("details/aero-macro.webp"), w: 1250, h: 938 },
      { id: "wheel", src: m("details/wheel-macro.webp"), w: 1250, h: 938 },
      { id: "diffuser", src: m("details/diffuser-macro.webp"), w: 1250, h: 938 },
    ],
  },
  circuit: {
    desktop: m("performance/night-circuit.webp"),
    mobile: m("mobile/performance.webp"),
    keysDesktop: [
      m("sequences/night-circuit/key-000-entry.webp"),
      m("sequences/night-circuit/key-032-apex.webp"),
      m("sequences/night-circuit/key-063-tracking.webp"),
      m("sequences/night-circuit/key-095-exit.webp"),
    ],
    keysMobile: [m("mobile/night-circuit-motion-entry.webp"), m("mobile/performance.webp"), m("mobile/night-circuit-motion-exit.webp")],
  },
  cockpit: {
    cabin: m("cockpit/cabin.webp"),
    mobile: m("mobile/cockpit.webp"),
    wheel: m("cockpit/wheel-controls.webp"),
    instruments: m("cockpit/instrumentation.webp"),
    controls: m("cockpit/controls-macro.webp"),
    materials: m("cockpit/materials-macro.webp"),
    seat: m("cockpit/seat-material.webp"),
  },
  engineering: {
    profile: m("derived/engineering-en/technical-profile.svg"),
    flow: m("derived/engineering-en/aero-flow.svg"),
    architecture: m("derived/engineering-en/architecture-study.svg"),
    orthoSide: m("engineering/ortho-side.webp"),
    orthoFront: m("engineering/ortho-front.webp"),
    orthoRear: m("engineering/ortho-rear-three.webp"),
    wordmark: m("engineering/noir-wordmark.svg"),
    emblem: m("engineering/noir-emblem.svg"),
  },
  final: {
    desktop: m("exterior/final-statement.webp"),
    mobile: m("mobile/final-statement.webp"),
    keysDesktop: [
      m("sequences/final-statement/key-000-entry.webp"),
      m("sequences/final-statement/key-047-signature.webp"),
      m("sequences/final-statement/key-095-outro.webp"),
    ],
    // phones use the single portrait plate: blending the differently-framed key plates ghosted a second car
    keysMobile: [m("mobile/final-statement.webp")],
  },
} as const;

export const chapters = [
  { id: "awakening", n: "01", title: "The Awakening" },
  { id: "sculpted", n: "02", title: "Sculpted by Speed" },
  { id: "performance", n: "03", title: "Unleash Performance" },
  { id: "cockpit", n: "04", title: "The Cockpit" },
  { id: "engineering", n: "05", title: "Engineering Unleashed" },
  { id: "configurator", n: "06", title: "Make It Yours" },
  { id: "statement", n: "07", title: "The Final Statement" },
] as const;
export type ChapterId = (typeof chapters)[number]["id"];

/** Fictional design targets from VEHICLE_BIBLE.md — never presented as measured data. */
export const specs = {
  power: 820, // kW peak combined
  zeroTo100: 2.2,
  topSpeed: 320,
  range: 370,
  battery: 98,
  volts: 800,
  length: 4620,
  width: 2030,
  height: 1085,
  wheelbase: 3050,
} as const;
