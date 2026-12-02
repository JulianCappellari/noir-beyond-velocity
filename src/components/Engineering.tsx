"use client";

import { useEffect, useRef, useState } from "react";
import { media, specs } from "@/lib/media";
import { refreshScroll, gsap, ScrollTrigger, SplitText, useMotion } from "./CinemaProvider";

type Cap = { id: string; label: string; title: string; copy: string };
const caps: Cap[] = [
  { id: "form", label: "Form", title: "Proportion before power", copy: "Nominal concept dimensions. The cabin sits far forward, the shoulders wide over the rear axle, and the roof stops at 1,085 mm." },
  { id: "flow", label: "Flow", title: "Air is a material", copy: "A qualitative sketch of flow over the cabin, through the side channel and under the floor. Illustrative only — no simulation has been run." },
  { id: "structure", label: "Structure", title: "A: Body & structure", copy: "Large continuous planes in a single skin. The channel and the cabin tear-drop are the structure’s visible logic." },
  { id: "battery", label: "Battery", title: "B: Flat pack", copy: "A low, flat battery between the axles — 98 kWh gross, 91 kWh usable and 800 V nominal as design targets." },
  { id: "drive", label: "Drive", title: "C: One motor per axle", copy: "Two electric units, one on each axle, for a combined 820 kW peak target. Concept layout, not to scale." },
];

const rows: [string, number, string][] = [
  ["Length", specs.length, "mm"],
  ["Width", specs.width, "mm"],
  ["Height", specs.height, "mm"],
  ["Wheelbase", specs.wheelbase, "mm"],
];

/**
 * 05 — ENGINEERING UNLEASHED
 * A cold, drawn-sheet world after the warm cabin: the studio photograph is wiped into the dimension sheet by a
 * scan line, the flow sheet gets a travelling light pulse (duplicate layer + animated mask), and the exploded
 * architecture sheet is toured by camera moves to three regions. Everything is labelled as concept/fictional.
 */
export function Engineering() {
  const { reduced, mobile } = useMotion();
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    if (reduced || mobile === null || !root.current) return;
    const el = root.current;
    const ctx = gsap.context(() => {
      const introSplit = new SplitText(".eng-title", { type: "lines", mask: "lines" });
      const nums = Array.from(el.querySelectorAll<HTMLElement>("[data-count]"));
      const counter = { v: 0 };
      const T = 1; // step length
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          id: "engineering",
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.7,
          refreshPriority: 3,
          invalidateOnRefresh: true,
        },
      });
      tlRef.current = tl;
      const wipe = (layer: string, at: number) => {
        tl.fromTo(layer, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.7, ease: "power3.inOut" }, at);
        tl.fromTo(".eng-scan", { xPercent: -100, opacity: 1 }, { xPercent: 0, opacity: 1, duration: 0.7, ease: "power3.inOut" }, at);
        tl.set(".eng-scan", { opacity: 0 }, at + 0.7);
      };
      const cap = (i: number, at: number, until: number | null) => {
        tl.fromTo(`.eng-cap[data-i="${i}"]`, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, at);
        if (until !== null) tl.to(`.eng-cap[data-i="${i}"]`, { opacity: 0, y: -18, duration: 0.2, ease: "power2.in" }, until);
      };
      const mark = (i: number, at: number) => tl.call(() => setActive(i), undefined, at);
      const arch = { x: 0, y: 0, s: 1 };
      const setArch = () => gsap.set(".eng-arch", { xPercent: arch.x, yPercent: arch.y, scale: arch.s });

      tl.from(introSplit.lines, { yPercent: 110, duration: 0.4, ease: "expo.out", stagger: 0.1 }, 0.02);
      tl.to(".eng-intro", { opacity: 0, y: -26, duration: 0.3, ease: "power2.in" }, 0.55);
      // 1 — form
      const t1 = 0.7;
      mark(0, 0);
      mark(0, t1 - 0.01);
      wipe(".eng-layer-profile", t1);
      cap(0, t1 + 0.4, t1 + T + 0.35);
      tl.fromTo(counter, { v: 0 }, { v: 1, duration: 0.8, ease: "power2.out", onUpdate: () => nums.forEach((n) => (n.textContent = Math.round(Number(n.dataset.count) * counter.v).toLocaleString("en-US"))) }, t1 + 0.3);
      tl.fromTo(".eng-specs", { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.3, ease: "power2.out" }, t1 + 0.4);
      tl.to(".eng-specs", { opacity: 0, duration: 0.2 }, t1 + T + 0.35);
      // 2 — flow
      const t2 = t1 + T + 0.55;
      tl.addLabel("flow", t2 - 0.05);
      mark(1, t2);
      wipe(".eng-layer-flow", t2);
      cap(1, t2 + 0.4, t2 + T + 0.5);
      tl.fromTo(".eng-flow-glow", { "--mx": "-20%" }, { "--mx": "120%", duration: T + 0.4 }, t2 + 0.5);
      // 3 — architecture, three regions
      const t3 = t2 + T + 0.7;
      tl.addLabel("architecture", t3 - 0.05);
      mark(2, t3);
      wipe(".eng-layer-arch", t3);
      [
        { y: 0.33, z: 2.3 },
        { y: 0.56, z: 2.3 },
        { y: 0.79, z: 2.1 },
      ].forEach((r, k) => {
        const at = t3 + 0.5 + k * 1.0;
        const zz = mobile ? r.z * 0.7 : r.z;
        tl.to(arch, { x: 0, y: -(r.y - 0.5) * 100 * zz, s: zz, duration: 0.5, ease: "power3.inOut", onUpdate: setArch }, at);
        tl.call(() => setActive(2 + k), undefined, at + 0.1);
        cap(2 + k, at + 0.2, k < 2 ? at + 0.85 : null);
        if (k === 0) tl.fromTo(".eng-sheet-label", { opacity: 0 }, { opacity: 1, duration: 0.2 }, at);
      });
      tl.addLabel("end", t3 + 0.5 + 3 * 1.0);
      tl.to(".eng-fade", { opacity: 1, duration: 0.35, ease: "power2.in" }, t3 + 0.5 + 3 * 1.0 - 0.1);
      tl.set({}, {}, t3 + 0.5 + 3 * 1.0 + 0.3);
      return () => introSplit.revert();
    }, root);
    refreshScroll();
    return () => {
      tlRef.current = null;
      ctx.revert();
      refreshScroll();
    };
  }, [reduced, mobile]);

  const jump = (i: number) => {
    const tl = tlRef.current;
    const st = ScrollTrigger.getById("engineering");
    if (!tl || !st) {
      document.getElementById(`eng-fig-${caps[i].id}`)?.scrollIntoView({ block: "center" });
      return;
    }
    const labels = [0.7 + 0.55, tl.labels.flow + 0.55, tl.labels.architecture + 0.5 + 0.35, tl.labels.architecture + 1.5 + 0.35, tl.labels.architecture + 2.5 + 0.35];
    const pos = st.start + (labels[i] / tl.duration()) * (st.end - st.start);
    const lenis = (window as unknown as { __lenis?: { scrollTo: (n: number, o?: object) => void } }).__lenis;
    if (lenis) lenis.scrollTo(pos, { duration: 1.4 });
    else window.scrollTo({ top: pos });
  };

  return (
    <section id="engineering" ref={root} className="chapter eng" aria-labelledby="eng-title" tabIndex={-1}>
      <div className="pin eng-pin">
        <div className="eng-grid" aria-hidden="true" />
        <div className="eng-intro">
          <p className="eyebrow">
            <b>05</b> Engineering
          </p>
          <h2 id="eng-title" className="display eng-title">
            Engineering
            <br />
            unleashed
          </h2>
          <p className="lede">Concept-level drawings of the NØ1. Every figure on this page is a fictional design target.</p>
        </div>

        <div className="eng-stage">
          <figure className="eng-layer eng-layer-photo" id="eng-fig-form">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={media.engineering.orthoSide} alt="Studio orthographic side view of the NØ1 before it is drawn into a dimension sheet" width={1200} height={675} decoding="async" loading="lazy" />
          </figure>
          <figure className="eng-layer eng-layer-profile">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={media.engineering.profile} alt="Dimension sheet of the NØ1 profile: length 4,620 mm, wheelbase 3,050 mm, height 1,085 mm (fictional concept)" width={1200} height={690} decoding="async" loading="lazy" />
          </figure>
          <figure className="eng-layer eng-layer-flow" id="eng-fig-flow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={media.engineering.flow} alt="Qualitative airflow sketch: flow over the cabin, through the side channel and under the floor (illustrative, no simulation)" width={1200} height={690} decoding="async" loading="lazy" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="eng-flow-glow" src={media.engineering.flow} alt="" aria-hidden="true" width={1200} height={690} decoding="async" loading="lazy" />
          </figure>
          <figure className="eng-layer eng-layer-arch" id="eng-fig-structure">
            <div className="eng-arch">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={media.engineering.architecture} alt="Exploded concept sheet in three levels: body structure, a flat battery pack, and one electric drive unit per axle" width={1200} height={740} decoding="async" loading="lazy" />
            </div>
          </figure>
          <i className="eng-scan" aria-hidden="true" />
          <p className="eng-sheet-label" aria-hidden="true">
            Concept sheet · not to scale
          </p>
        </div>

        <div className="eng-panel">
          <nav className="eng-jump" aria-label="Jump to an engineering view">
            {caps.map((c, i) => (
              <button key={c.id} type="button" aria-current={active === i} onClick={() => jump(i)}>
                <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span> {c.label}
              </button>
            ))}
          </nav>
          <div className="eng-caps">
            {caps.map((c, i) => (
              <div key={c.id} className="eng-cap" data-i={i} id={i > 1 ? undefined : undefined}>
                <h3 className="display">{c.title}</h3>
                <p>{c.copy}</p>
              </div>
            ))}
          </div>
          <dl className="eng-specs" aria-label="Nominal dimensions (fictional concept)">
            {rows.map(([k, v, u]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>
                  <b data-count={v}>{v.toLocaleString("en-US")}</b> {u}
                </dd>
              </div>
            ))}
          </dl>
          <p className="disclaimer eng-disc">Fictional vehicle. Specifications are narrative design targets — not measured, simulated or homologated.</p>
        </div>
        <div className="eng-fade cut-flash" aria-hidden="true" />
      </div>
    </section>
  );
}
