"use client";

import { useEffect, useRef } from "react";
import { media } from "@/lib/media";
import { refreshScroll, gsap, SplitText, useMotion } from "./CinemaProvider";

const steps = [
  {
    id: "wheel",
    title: "A wheel you read with your thumbs",
    copy: "Oval, flat-bottomed, two spokes. Knurled titanium controls sit where the thumbs fall — no touchscreen between you and the road.",
    src: media.cockpit.controls,
    w: 1250,
    h: 938,
    alt: "NØ1 steering wheel: flat oval rim in suede with two titanium spokes and knurled thumb controls",
    focus: [0.36, 0.47],
    zoom: 2.0,
  },
  {
    id: "instruments",
    title: "One low line of data",
    copy: "The cluster sits beneath the sight line: speed, power and charge in a slim band that gets out of the way when you drive hard.",
    src: media.cockpit.instruments,
    w: 1020,
    h: 226,
    alt: "NØ1 instrument binnacle: a slim low display behind the wheel with a thin red light seam running along the dash",
    focus: [0.3, 0.34],
    zoom: 2.6,
  },
  {
    id: "controls",
    title: "Knurled titanium, carbon bridge",
    copy: "Three machined dials on a narrow carbon bridge between the seats. Every click is mechanical.",
    src: media.cockpit.materials,
    w: 1250,
    h: 938,
    alt: "NØ1 centre bridge: three knurled titanium dials set in woven carbon",
    focus: [0.58, 0.58],
    zoom: 2.1,
  },
  {
    id: "materials",
    title: "Carbon, microsuede, one red seam",
    copy: "Satin carbon, charcoal microsuede and a single crimson light line that runs the width of the dash.",
    src: media.cockpit.wheel,
    w: 836,
    h: 537,
    alt: "Wide view of the NØ1 cabin: suede wheel, brushed titanium dash trim and the thin crimson light seam",
    focus: [0.62, 0.37],
    zoom: 1.6,
  },
  {
    id: "seats",
    title: "Two seats. Nothing spare.",
    copy: "Carbon-shell buckets in microsuede with burgundy double stitching. A raised rim keeps your shoulders planted.",
    src: media.cockpit.seat,
    w: 1012,
    h: 527,
    alt: "NØ1 bucket seat in charcoal microsuede with burgundy double stitching and a carbon shell edge",
    focus: [0.74, 0.7],
    zoom: 1.8,
  },
];

/**
 * 04 — THE COCKPIT
 * Exterior → interior is a hard, *authored* cut: the circuit goes black, a crimson seam draws across the frame,
 * and two shutters part onto the cabin (a physically continuous travelling is not possible with still plates —
 * documented). Inside, the camera glides between regions of the cabin plate while macro plates scan in.
 */
export function Cockpit() {
  const { reduced, mobile } = useMotion();
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reduced || mobile === null || !root.current) return;
    const el = root.current;
    const ctx = gsap.context(() => {
      const splits = gsap.utils.toArray<HTMLElement>(".cp-title").map((t) => new SplitText(t, { type: "lines", mask: "lines" }));
      splits.forEach((s) => gsap.set(s.lines, { yPercent: 110 }));
      const intro = new SplitText(".cp-intro-title", { type: "lines", mask: "lines" });
      gsap.set(intro.lines, { yPercent: 110 });
      const unit = 1.0;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          id: "cockpit",
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.7,
          refreshPriority: 4,
          invalidateOnRefresh: true,
        },
      });
      const cam = { x: 0, y: 0, s: 1.14 };
      // never let the camera travel past the plate edge (would reveal black borders on tall phone screens)
      const setCam = () => {
        const lim = Math.max(0, (cam.s - 1) * 50);
        gsap.set(".cp-cam", { xPercent: Math.max(-lim, Math.min(lim, cam.x)), yPercent: Math.max(-lim, Math.min(lim, cam.y)), scale: cam.s });
      };
      setCam();
      // the cut
      tl.fromTo(".cp-seam", { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.35, ease: "power3.inOut" }, 0)
        .to(".cp-door-t", { yPercent: -101, duration: 0.55, ease: "power4.inOut" }, 0.4)
        .to(".cp-door-b", { yPercent: 101, duration: 0.55, ease: "power4.inOut" }, 0.4)
        .to(".cp-seam", { opacity: 0, duration: 0.2 }, 0.8)
        .to(cam, { s: 1, duration: 1.2, ease: "power2.out", onUpdate: setCam }, 0.4)
        .to(intro.lines, { yPercent: 0, duration: 0.5, ease: "expo.out", stagger: 0.1 }, 0.85)
        .fromTo(".cp-intro-copy", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.3 }, 1.1)
        .to(".cp-intro", { opacity: 0, y: -30, duration: 0.35, ease: "power2.in" }, 1.9);

      steps.forEach((st, i) => {
        const t0 = 2.2 + i * 1.3 * unit;
        const z = mobile ? st.zoom * 0.75 : st.zoom;
        const shift = mobile ? 0 : 14;
        const target = { x: -(st.focus[0] - 0.5) * 100 * z + shift, y: -(st.focus[1] - 0.5) * 100 * z, s: z };
        tl.to(cam, { ...target, duration: 0.6, ease: "power3.inOut", onUpdate: setCam }, t0);
        tl.fromTo(`.cp-hot`, { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: "power2.out" }, t0 + 0.5);
        // plate scan reveal
        tl.fromTo(`.cp-plate[data-i="${i}"]`, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.45, ease: "power3.inOut" }, t0 + 0.35);
        tl.fromTo(`.cp-plate[data-i="${i}"] img`, { scale: 1.22, yPercent: -6 }, { scale: 1, yPercent: 0, duration: 1.1 }, t0 + 0.35);
        tl.fromTo(`.cp-plate[data-i="${i}"] .cp-scan`, { yPercent: 0, opacity: 1 }, { yPercent: 100, opacity: 0, duration: 0.5, ease: "power3.inOut" }, t0 + 0.35);
        tl.to(splits[i].lines, { yPercent: 0, duration: 0.4, ease: "expo.out", stagger: 0.08 }, t0 + 0.45);
        tl.fromTo(`.cp-cap[data-i="${i}"]`, { opacity: 0 }, { opacity: 1, duration: 0.15 }, t0 + 0.4);
        tl.fromTo(`.cp-cap[data-i="${i}"] .cp-copy`, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, t0 + 0.6);
        // exit of this step (except the last: it lingers into the release)
        if (i < steps.length - 1) {
          tl.to(`.cp-plate[data-i="${i}"]`, { clipPath: "inset(100% 0 0 0)", duration: 0.3, ease: "power3.in" }, t0 + 1.02);
          tl.to(`.cp-cap[data-i="${i}"]`, { opacity: 0, duration: 0.2 }, t0 + 1.05);
          tl.to(`.cp-hot`, { opacity: 0, duration: 0.15 }, t0 + 1.1);
        }
        tl.to(`.cp-dot[data-i="${i}"]`, { backgroundColor: "#f0455d", scaleY: 1, duration: 0.2 }, t0 + 0.3);
      });
      const end = 2.2 + steps.length * 1.3;
      tl.to(".cp-cap, .cp-plate, .cp-hot", { opacity: 0, duration: 0.3 }, end - 0.1).to(".cp-fade", { opacity: 1, duration: 0.4, ease: "power2.in" }, end - 0.1);
      tl.set({}, {}, end + 0.35);
      return () => {
        splits.forEach((s) => s.revert());
        intro.revert();
      };
    }, root);
    refreshScroll();
    return () => {
      ctx.revert();
      refreshScroll();
    };
  }, [reduced, mobile]);

  return (
    <section id="cockpit" ref={root} className="chapter cockpit" aria-labelledby="cp-title" tabIndex={-1}>
      <div className="pin cp-pin">
        <div className="cp-cam">
          <picture>
            <source media="(max-width: 767px)" srcSet={media.cockpit.mobile} />
            { }
            <img className="cp-cabin" src={media.cockpit.cabin} alt="Cabin of the NØ1 seen through the open driver door: oval suede wheel, low instrument band, carbon centre bridge, two bucket seats and a thin red light seam" width={1440} height={810} decoding="async" loading="lazy" />
          </picture>
        </div>
        <div className="cp-vignette" aria-hidden="true" />

        <div className="cp-intro">
          <p className="eyebrow">
            <b>04</b> Interior
          </p>
          <h2 id="cp-title" className="display cp-intro-title">
            The cockpit
          </h2>
          <p className="lede cp-intro-copy">You don’t get in a NØ1. You put it on. Step through the door.</p>
        </div>

        <span className="cp-hot" aria-hidden="true" />

        {steps.map((s, i) => (
          <div key={s.id} className="cp-step">
            <figure className="cp-plate" data-i={i} data-id={s.id} style={{ aspectRatio: `${s.w} / ${s.h}` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.src} alt={s.alt} width={s.w} height={s.h} decoding="async" loading="lazy" />
              <i className="cp-scan" aria-hidden="true" />
            </figure>
            <div className="cp-cap" data-i={i}>
              <p className="cp-index" aria-hidden="true">
                {String(i + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}
              </p>
              <h3 className="display cp-title">{s.title}</h3>
              <p className="cp-copy">{s.copy}</p>
            </div>
          </div>
        ))}

        <ol className="cp-dots" aria-hidden="true">
          {steps.map((s, i) => (
            <li key={s.id} className="cp-dot" data-i={i} />
          ))}
        </ol>

        {/* the authored cut: seam + shutters */}
        <div className="cp-door cp-door-t" aria-hidden="true" />
        <div className="cp-door cp-door-b" aria-hidden="true" />
        <div className="cp-seam" aria-hidden="true" />
        <div className="cp-fade cut-flash" aria-hidden="true" />
      </div>
    </section>
  );
}
