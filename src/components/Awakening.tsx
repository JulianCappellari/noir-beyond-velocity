"use client";

import { useEffect, useRef, useState } from "react";
import { media, specs } from "@/lib/media";
import { clamp01, range, smooth } from "@/lib/sequence";
import { CinemaCanvas, type CinemaHandle } from "./CinemaCanvas";
import { refreshScroll, gsap, ScrollTrigger, SplitText, scrollToId, useMotion } from "./CinemaProvider";

/**
 * 01 — THE AWAKENING
 * Technique: WebGL frame-sequence (40 hi-res frames derived from Codex's 5 s film) blended by a
 * shader that adds a travelling light blade. Phase A is time-based (darkness → ignition → reveal),
 * phase B is scroll-scrubbed (camera push-in toward the three-bar signature, blade re-crosses the
 * bodywork, fade to black that hands over to chapter 02).
 */
export function Awakening() {
  const { reduced, mobile } = useMotion();
  const root = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const cv = useRef<CinemaHandle>(null);
  const [status, setStatus] = useState<"idle" | "ready" | "failed">("idle");
  const title = useRef<HTMLHeadingElement>(null);

  const urls = mobile === null ? [] : Array.from({ length: mobile ? media.heroFrames.mobile.count : media.heroFrames.desktop.count }, (_, i) => (mobile ? media.heroFrames.mobile.url(i) : media.heroFrames.desktop.url(i)));

  useEffect(() => {
    if (status === "failed") document.documentElement.classList.remove("cinema");
  }, [status]);

  useEffect(() => {
    if (reduced || mobile === null || status !== "ready" || !root.current || !pin.current) return;
    const el = root.current;
    const focus = mobile ? { cx: 0.4, cy: 0.7 } : { cx: 0.43, cy: 0.67 };
    const S = { p: 0, exp: 0, sweepI: -1, ampI: 0, introDone: false, q: 0 };
    const M = { x: 0.6, y: 0.55, a: 0 };
    const draw = () => {
      const q = S.q;
      const sweepS = range(q, 0.04, 0.72) * 1.4 - 0.2;
      const ampS = smooth(0.02, 0.15, q) * (1 - smooth(0.7, 0.8, q)) * 0.95;
      const sweep = S.introDone ? sweepS : S.sweepI;
      const amt = S.introDone ? ampS : S.ampI;
      cv.current?.draw(S.p, {
        exposure: S.exp,
        sweep,
        sweepAmt: amt,
        zoom: (mobile ? 1.14 : 1) * (1 + 0.62 * smooth(0, 1, q) ** 1.2),
        cx: focus.cx,
        cy: focus.cy,
        vignette: 0.5 + 0.35 * q,
        fade: smooth(0.84, 1, q),
        aberr: 0.0016 * Math.sin(Math.PI * clamp01(q * 1.2)),
        lx: M.x,
        ly: M.y,
        lamt: M.a * (1 - smooth(0.05, 0.5, q)),
        shakeX: (M.x - 0.5) * -0.012 * M.a,
        shakeY: (M.y - 0.5) * 0.008 * M.a,
      });
    };

    const ctx = gsap.context(() => {
      const split = new SplitText(title.current!.querySelectorAll(".t-line"), { type: "words,chars", charsClass: "hero-char", mask: "chars", aria: "none" });
      gsap.set(split.chars, { yPercent: 115 });
      gsap.set(".hero-reveal", { opacity: 0, y: 24 });
      gsap.set(".hero-ignite", { opacity: 1 });
      const fine = window.matchMedia("(pointer: fine)").matches;
      const onMove = (e: PointerEvent) => {
        if (!S.introDone || !fine) return;
        const r = pin.current!.getBoundingClientRect();
        gsap.to(M, { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, a: 0.55, duration: 0.7, ease: "power3.out", overwrite: true, onUpdate: draw });
      };
      const onLeave = () => gsap.to(M, { a: 0, duration: 0.8, onUpdate: draw });
      pin.current!.addEventListener("pointermove", onMove);
      pin.current!.addEventListener("pointerleave", onLeave);
      draw();

      const intro = gsap.timeline({ delay: 0.2, onUpdate: draw, onComplete: () => { S.introDone = true; draw(); } });
      intro
        .fromTo(".hero-ignite svg", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.9, ease: "power3.inOut" }, 0)
        .fromTo(".ignite-line", { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "expo.out" }, 0.3)
        .to(".hero-ignite", { opacity: 0, scale: 1.12, duration: 0.8, ease: "power2.in" }, 1.5)
        .to(S, { p: 1, duration: 4.6, ease: "power1.inOut" }, 0)
        .to(S, { exp: 1, duration: 1.8, ease: "power2.out" }, 0.1)
        .fromTo(S, { sweepI: -0.25, ampI: 0 }, { sweepI: 1.25, duration: 2.8, ease: "power2.inOut" }, 0.9)
        .to(S, { ampI: 0.9, duration: 0.8, ease: "power2.out" }, 0.9)
        .to(S, { ampI: 0, duration: 0.9, ease: "power2.in" }, 2.8)
        .to(split.chars, { yPercent: 0, duration: 1.15, ease: "expo.out", stagger: 0.07 }, 2.1)
        .to(".hero-reveal", { opacity: 1, y: 0, duration: 1.1, ease: "power3.out", stagger: 0.12 }, 3.0);

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          id: "awakening",
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.7,
          refreshPriority: 7,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            S.q = self.progress;
            if (S.q > 0.001 && !S.introDone) {
              // user took over: finish the reveal instantly so scroll never fights the intro
              intro.progress(1);
              S.introDone = true;
            }
            draw();
          },
        },
      });
      tl.to(".hero-copy", { yPercent: -10, opacity: 0, duration: 0.14 }, 0.01)
        .to(".hero-specs, .scroll-cue", { opacity: 0, duration: 0.15 }, 0)
        .fromTo(".hero-beat", { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.18, ease: "power2.out" }, 0.3)
        .to(".hero-beat", { opacity: 0, y: -40, duration: 0.14, ease: "power2.in" }, 0.62)
        .fromTo(".hero-beat-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.22, ease: "power2.out" }, 0.3);
      return () => {
        split.revert();
        pin.current?.removeEventListener("pointermove", onMove);
        pin.current?.removeEventListener("pointerleave", onLeave);
      };
    }, root);

    refreshScroll();
    return () => {
      ctx.revert();
      refreshScroll();
    };
  }, [reduced, mobile, status]);

  return (
    <section id="awakening" ref={root} className="chapter hero" aria-labelledby="hero-title" tabIndex={-1}>
      <div className="pin hero-pin" ref={pin}>
        <div className="hero-media">
          <CinemaCanvas
            ref={cv}
            urls={urls}
            still={media.hero.desktop}
            stillMobile={media.hero.mobile}
            desktopFinalStills={media.hero.desktopSources}
            stillFromFrame={mobile === false ? media.heroFrames.desktop.stillFromFrame : undefined}
            disabled={reduced || mobile === null}
            alt="NOIR NØ1, a low black electric hypercar seen from the front three-quarter, its three-bar headlights lit"
            className="start-dark"
            priority
            dprCap={1.75}
            base={{ anchor: 0.7 }}
            onStatus={setStatus}
          />
          <div className="hero-scrim" aria-hidden="true" />
        </div>

        <div className="hero-ignite" aria-hidden="true">
          <svg viewBox="0 0 96 96" width="120" height="120">
            <path className="ignite-bar" fill="#cdd1d5" d="M12 73 56 23h15L27 73Z" />
            <path className="ignite-bar" fill="#cdd1d5" d="M38 73 82 23h14L52 73Z" />
          </svg>
          <i className="ignite-line" />
        </div>

        <div className="hero-copy">
          <p className="eyebrow hero-reveal">
            <b>01</b> World premiere · Beyond Velocity
          </p>
          <h1 id="hero-title" className="display hero-title" ref={title} aria-label="NOIR NØ1">
            <span className="t-line">NOIR</span>
            <span className="t-line t-sub">NØ1</span>
          </h1>
          <p className="lede hero-reveal">An electric hypercar cut from a single blade of light. Scroll — it wakes up.</p>
          <div className="hero-actions hero-reveal">
            <button className="btn" onClick={() => scrollToId("sculpted")}>
              Begin the sequence
            </button>
            <button className="btn ghost" onClick={() => scrollToId("configurator")}>
              Make it yours
            </button>
          </div>
        </div>

        <div className="hero-beat" aria-hidden="true">
          <span className="hero-beat-rule" aria-hidden="true" />
          <p className="display">
            Three bars of light.
            <br />
            One signature.
          </p>
          <p className="beat-sub">Every NØ1 line — roof, shoulder, lamp — is cut at the same angle. You can recognise it in the dark.</p>
        </div>

        <ul className="hero-specs hero-reveal" aria-label="Design targets (fictional concept)">
          <li>
            <b>{specs.power}</b> kW <span>peak</span>
          </li>
          <li>
            <b>{specs.zeroTo100.toFixed(1)}</b> s <span>0–100 km/h</span>
          </li>
          <li>
            <b>{specs.topSpeed}</b> km/h <span>top speed</span>
          </li>
          <li className="spec-note">Fictional design targets</li>
        </ul>
        <div className="scroll-cue hero-reveal" aria-hidden="true">
          <span>Scroll</span>
          <i />
        </div>
      </div>
      {/* static editions (reduced motion / no JS / no WebGL) show the beat as normal flowing copy */}
      <div className="hero-beat-static">
        <p className="display">Three bars of light. One signature.</p>
        <p className="beat-sub">Every NØ1 line — roof, shoulder, lamp — is cut at the same angle. You can recognise it in the dark.</p>
      </div>
    </section>
  );
}
