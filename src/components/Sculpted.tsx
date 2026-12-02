"use client";

import { useEffect, useRef } from "react";
import { media } from "@/lib/media";
import { refreshScroll, gsap, SplitText, useMotion } from "./CinemaProvider";

const steps = [
  {
    id: "headlight",
    n: "01",
    title: "Three cuts of light",
    copy: "Three white blades per side, set at the angle of the roofline. Switched off, the NØ1 is still unmistakable.",
    alt: "Macro of the NØ1 headlight: three parallel white light blades inside a black wedge housing above a carbon splitter",
    focus: [0.12, 0.57],
    zoom: 2.0,
  },
  {
    id: "aero",
    n: "02",
    title: "The side channel",
    copy: "A deep channel opens behind the front wheel and climbs to the shoulder — the single gesture that organises the whole body.",
    alt: "Macro of the NØ1 flank: the deep side channel rising from behind the front wheel under raking light",
    focus: [0.5, 0.52],
    zoom: 1.7,
  },
  {
    id: "wheel",
    n: "03",
    title: "Five arms, no compromise",
    copy: "Machined edges, carbon-ceramic discs, crimson calipers. Low-profile rubber on 20 and 21 inch rims — design targets, not claims.",
    alt: "Macro of a NØ1 five-arm wheel with brushed titanium edges and a crimson brake caliper",
    focus: [0.26, 0.62],
    zoom: 1.9,
  },
  {
    id: "diffuser",
    n: "04",
    title: "Light at the tail",
    copy: "Three crimson strokes per corner above a vented carbon diffuser. No exhausts. Nothing to hide.",
    alt: "Macro of the NØ1 rear: crimson light strokes above the vertical fins of a carbon diffuser",
    focus: [0.92, 0.58],
    zoom: 1.9,
  },
];

const FROM = "polygon(0% 0%, 0% 0%, -30% 100%, -30% 100%)";
const poly = (x: number) => `polygon(0% 0%, ${x}% 0%, ${x - 30}% 100%, 0% 100%)`;

/**
 * 02 — SCULPTED BY SPEED
 * Camera choreography over the profile plate; each detail arrives through a 45° blade wipe
 * with a bright leading edge. The profile uses `screen` blending so the outlined title sits
 * *behind* the car — depth by compositing, not by a 3D engine.
 */
export function Sculpted() {
  const { reduced, mobile } = useMotion();
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reduced || mobile === null || !root.current) return;
    const el = root.current;
    const ctx = gsap.context(() => {
      const splits = gsap.utils.toArray<HTMLElement>(".macro-title").map((t) => new SplitText(t, { type: "words,chars", mask: "chars" }));
      splits.forEach((s) => gsap.set(s.chars, { yPercent: 115 }));
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          id: "sculpted",
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.8,
          refreshPriority: 6,
          invalidateOnRefresh: true,
        },
      });

      const cam = { x: 0, y: 0, s: 1 };
      const setCam = () => gsap.set(".sculpt-cam", { xPercent: cam.x, yPercent: cam.y, scale: cam.s });
      gsap.set(".sculpt-cam", { transformOrigin: "50% 50%" });
      tl.set({}, {}, 0);

      // intro: words slide in opposite directions while the title lines rise
      tl.fromTo(".w1", { xPercent: 6 }, { xPercent: -12, duration: 6 }, 0).fromTo(".w2", { xPercent: -6 }, { xPercent: 10, duration: 6 }, 0);
      tl.from(".sculpt-intro > *", { opacity: 0, y: 24, duration: 0.4, ease: "power3.out", stagger: 0.1 }, 0.02);
      tl.to(".sculpt-intro", { opacity: 0, y: -40, duration: 0.4, ease: "power2.in" }, 0.75);

      steps.forEach((st, i) => {
        const t0 = 1 + i * 1.25; // each step takes 1.25 units
        const fx = st.focus[0];
        const fy = st.focus[1];
        const z = mobile ? st.zoom * 0.8 : st.zoom;
        const target = { x: -(fx - 0.5) * 100 * z, y: -(fy - 0.5) * 100 * z, s: z };
        // camera travels along the car
        tl.to(cam, { ...target, duration: 0.55, ease: "power3.inOut", onUpdate: setCam }, t0 - 0.1);
        // blade wipe (macro + leading edge)
        const w = { x: 0 };
        const macro = `.macro[data-i="${i}"]`;
        const edge = `.macro-edge[data-i="${i}"]`;
        tl.to(
          w,
          {
            x: 130,
            duration: 0.5,
            ease: "power3.inOut",
            onUpdate: () => {
              const a = document.querySelector<HTMLElement>(macro);
              const b = document.querySelector<HTMLElement>(edge);
              if (a) a.style.clipPath = w.x <= 0 ? FROM : poly(w.x);
              if (b) b.style.clipPath = w.x <= 0 ? FROM : poly(Math.min(130, w.x + 2.2));
            },
          },
          t0 + 0.12,
        );
        tl.fromTo(`${macro} img`, { scale: 1.16 }, { scale: 1, duration: 1.1 }, t0 + 0.12);
        tl.to(splits[i].chars, { yPercent: 0, duration: 0.35, ease: "expo.out", stagger: 0.03 }, t0 + 0.4);
        tl.fromTo(`${macro} .macro-copy, ${macro} .macro-n`, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out", stagger: 0.06 }, t0 + 0.5);
        tl.to(`.sculpt-tick[data-i="${i}"]`, { scaleX: 1, duration: 1.05 }, t0 + 0.1);
      });
      // release: last macro fades to black for the cut into chapter 03
      tl.to(".sculpt-fade", { opacity: 1, duration: 0.5, ease: "power2.in" }, 1 + steps.length * 1.25 - 0.1);
      tl.set({}, {}, 1 + steps.length * 1.25 + 0.45);

      return () => {
        splits.forEach((s) => s.revert());
      };
    }, root);
    refreshScroll();
    return () => {
      ctx.revert();
      refreshScroll();
    };
  }, [reduced, mobile]);

  return (
    <section id="sculpted" ref={root} className="chapter sculpt" aria-labelledby="sculpt-title" tabIndex={-1}>
      <div className="pin sculpt-pin">
        <div className="sculpt-words" aria-hidden="true">
          <span className="w1 display">Sculpted</span>
          <span className="w2 display">by speed</span>
        </div>
        <div className="sculpt-cam">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="profile" src={media.speed.profile} alt="NOIR NØ1 in pure left profile: low roofline, deep side channel, five-arm wheels" width={1440} height={810} decoding="async" loading="lazy" />
        </div>

        <div className="sculpt-intro">
          <p className="eyebrow">
            <b>02</b> Exterior
          </p>
          <h2 id="sculpt-title" className="display sculpt-intro-title">
            Sculpted
            <br />
            by speed
          </h2>
          <p className="lede">Nothing on the NØ1 is decoration. Follow the light from the nose to the tail.</p>
        </div>

        {steps.map((s, i) => (
          <figure className="macro-wrap" key={s.id}>
            <div className="macro-edge" data-i={i} aria-hidden="true" />
            <div className="macro" data-i={i}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={media.speed.details[i].src} alt={s.alt} width={1250} height={938} decoding="async" loading="lazy" />
              <div className="macro-shade" aria-hidden="true" />
              <figcaption className="macro-cap">
                <span className="macro-n display" aria-hidden="true">
                  {s.n}
                </span>
                <h3 className="macro-title display">{s.title}</h3>
                <p className="macro-copy">{s.copy}</p>
              </figcaption>
            </div>
          </figure>
        ))}

        <ol className="sculpt-progress" aria-hidden="true">
          {steps.map((s, i) => (
            <li key={s.id}>
              <i className="sculpt-tick" data-i={i} />
            </li>
          ))}
        </ol>
        <div className="sculpt-fade cut-flash" aria-hidden="true" />
      </div>
    </section>
  );
}
