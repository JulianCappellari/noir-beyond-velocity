"use client";

import { useEffect, useRef, useState } from "react";
import { media, specs } from "@/lib/media";
import { clamp01, lerp, range, smooth, speedAt } from "@/lib/sequence";
import { CinemaCanvas, type CinemaHandle } from "./CinemaCanvas";
import { refreshScroll, gsap, useMotion } from "./CinemaProvider";

/**
 * 03 — UNLEASH PERFORMANCE
 * The speed is *rendered*, not implied: scroll distance drives (a) a shader-side directional motion blur
 * whose radius follows scroll velocity, (b) chromatic aberration, (c) procedural speed streaks that avoid
 * the car body, (d) camera push + micro-shake, (e) a stretched, travelling headline and (f) a speedometer
 * that locks the fictional 0–100 / 820 kW / 320 km/h targets as they are passed.
 * The car/track plates are Codex's circuit photography (2.5D, no physical wheel spin — documented limitation).
 */
export function Performance() {
  const { reduced, mobile } = useMotion();
  const root = useRef<HTMLElement>(null);
  const cv = useRef<CinemaHandle>(null);
  const [status, setStatus] = useState<"idle" | "ready" | "failed">("idle");
  const urls = mobile === null ? [] : [...(mobile ? media.circuit.keysMobile : media.circuit.keysDesktop)];

  useEffect(() => {
    if (reduced || mobile === null || status !== "ready" || !root.current) return;
    const el = root.current;
    const S = { q: 0, vel: 0, t: 0, active: false };
    const num = el.querySelector<HTMLElement>(".perf-num");
    const metrics = Array.from(el.querySelectorAll<HTMLElement>(".perf-metric"));
    let lastSpeed = -1;

    const draw = () => {
      const q = S.q;
      const speed = speedAt(range(q, 0.05, 0.85));
      if (speed !== lastSpeed && num) {
        lastSpeed = speed;
        num.textContent = String(speed);
        metrics[0]?.classList.toggle("on", speed >= 100);
        metrics[1]?.classList.toggle("on", q > 0.45);
        metrics[2]?.classList.toggle("on", speed >= 318);
      }
      const v = S.vel;
      const push = smooth(0, 1, q);
      cv.current?.draw(q, {
        zoom: 1 + 0.2 * push,
        cx: 0.5,
        cy: 0.62,
        blur: 0.006 * smooth(0.08, 0.5, q) + 0.03 * v,
        aberr: 0.0012 * smooth(0.1, 0.6, q) + 0.005 * v,
        streaks: smooth(0.06, 0.32, q) * (0.6 + 0.4 * v),
        streakT: S.t * 0.35 + q * 5,
        tint: smooth(0.55, 0.95, q),
        shakeX: Math.sin(S.t * 47) * 0.0014 * (0.2 + v) * smooth(0.1, 0.4, q),
        shakeY: Math.cos(S.t * 39) * 0.001 * (0.2 + v) * smooth(0.1, 0.4, q),
        vignette: lerp(0.5, 0.78, push),
        exposure: lerp(0.9, 1.12, smooth(0, 0.5, q)),
        fade: Math.max(1 - smooth(0, 0.07, q), smooth(0.92, 1, q)),
      });
    };

    const tick = (_: number, dt: number) => {
      S.t += dt / 1000;
      S.vel *= 0.93;
      draw();
    };

    const ctx = gsap.context(() => {
      const hl = el.querySelector(".perf-headline");
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          id: "performance",
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.5,
          refreshPriority: 5,
          invalidateOnRefresh: true,
          onToggle: (self) => {
            S.active = self.isActive;
            if (self.isActive) gsap.ticker.add(tick);
            else {
              gsap.ticker.remove(tick);
              draw();
            }
          },
          onUpdate: (self) => {
            S.q = self.progress;
            S.vel = Math.max(S.vel, clamp01(Math.abs(self.getVelocity()) / 2600));
          },
          onLeave: () => { S.q = 1; draw(); },
          onLeaveBack: () => { S.q = 0; draw(); },
        },
      });
      tl.fromTo(hl, { xPercent: 12, scaleX: 1 }, { xPercent: -42, scaleX: 1.35, duration: 1 }, 0)
        .fromTo(".perf-headline", { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0)
        .to(".perf-headline", { opacity: 0.0, duration: 0.2 }, 0.8)
        .fromTo(".perf-hud", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.12, ease: "power2.out" }, 0.05)
        .to(".perf-hud", { opacity: 0, duration: 0.1 }, 0.88)
        .fromTo(".perf-metric", { opacity: 0, x: 40 }, { opacity: 1, x: 0, duration: 0.08, stagger: 0.07, ease: "power2.out" }, 0.18);
      draw();
    }, root);

    refreshScroll();
    return () => {
      gsap.ticker.remove(tick);
      ctx.revert();
      refreshScroll();
    };
  }, [reduced, mobile, status]);

  useEffect(() => {
    if (status === "failed") cv.current = null;
  }, [status]);

  return (
    <section id="performance" ref={root} className="chapter perf" aria-labelledby="perf-title" tabIndex={-1}>
      <div className="pin perf-pin">
        <div className="perf-media">
          <CinemaCanvas
            ref={cv}
            urls={urls}
            still={media.circuit.desktop}
            stillMobile={media.circuit.mobile}
            disabled={reduced || mobile === null}
            alt="NOIR NØ1 tracking low through a wet night circuit under concrete lighting, reflections streaming across the asphalt"
            dprCap={1.5}
            base={{ anchor: 0.55 }}
            sharp
            onStatus={setStatus}
          />
          <div className="perf-scrim" aria-hidden="true" />
        </div>

        <h2 id="perf-title" className="display perf-headline">
          <span className="eyebrow">
            <b>03</b> Performance
          </span>
          Unleash performance
        </h2>

        <div className="perf-hud">
          <p className="perf-readout" aria-hidden="true">
            <span className="perf-num">{reduced ? specs.topSpeed : 0}</span>
            <span className="perf-unit">km/h</span>
          </p>
          <ul className="perf-metrics" aria-label="Design targets (fictional concept)">
            <li className="perf-metric">
              <b>{specs.zeroTo100.toFixed(1)} s</b>
              <span>0–100 km/h</span>
            </li>
            <li className="perf-metric">
              <b>{specs.power} kW</b>
              <span>Peak, two motors</span>
            </li>
            <li className="perf-metric">
              <b>{specs.topSpeed} km/h</b>
              <span>Top speed</span>
            </li>
          </ul>
          <p className="perf-note disclaimer">Fictional concept · circuit and figures are design targets, not measurements.</p>
        </div>
        <div className="perf-fade cut-flash" aria-hidden="true" />
      </div>
    </section>
  );
}
