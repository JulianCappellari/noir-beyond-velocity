"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, SplitText);

type Ctx = {
  /** true when the OS asks for reduced motion OR the visitor turned cinematic motion off */
  reduced: boolean;
  userOff: boolean;
  setUserOff: (v: boolean) => void;
  /** null until mounted (SSR-safe) */
  mobile: boolean | null;
  ready: boolean;
};
const MotionCtx = createContext<Ctx>({ reduced: true, userOff: false, setUserOff: () => {}, mobile: null, ready: false });
export const useMotion = () => useContext(MotionCtx);

export function CinemaProvider({ children }: { children: ReactNode }) {
  const [osReduced, setOsReduced] = useState(true); // safest default until measured
  const [userOff, setUserOffState] = useState(false);
  const [mobile, setMobile] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mm = window.matchMedia("(max-width: 767px), (pointer: coarse) and (max-width: 1024px)");
    const upd = () => {
      setOsReduced(mq.matches);
      setMobile(mm.matches);
    };
    upd();
    mq.addEventListener("change", upd);
    mm.addEventListener("change", upd);
    try {
      setUserOffState(sessionStorage.getItem("noir.motion") === "off");
    } catch {}
    setReady(true);
    const onLoad = () => refreshScroll();
    window.addEventListener("load", onLoad);
    void document.fonts?.ready.then(onLoad);
    return () => {
      window.removeEventListener("load", onLoad);
      mq.removeEventListener("change", upd);
      mm.removeEventListener("change", upd);
    };
  }, []);

  const setUserOff = useCallback((v: boolean) => {
    setUserOffState(v);
    try {
      sessionStorage.setItem("noir.motion", v ? "off" : "on");
    } catch {}
  }, []);

  const reduced = osReduced || userOff;

  useEffect(() => {
    const d = document.documentElement;
    d.classList.toggle("reduced", reduced);
    if (ready) {
      d.classList.toggle("cinema", !reduced);
      (window as unknown as { __noirReady?: boolean }).__noirReady = true;
    }
  }, [reduced, ready]);

  // Smooth scroll, synchronised with ScrollTrigger. Disabled entirely for reduced motion.
  useEffect(() => {
    if (!ready || reduced) return;
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, smoothWheel: true, anchors: false });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      delete (window as unknown as { __lenis?: Lenis }).__lenis;
    };
  }, [ready, reduced]);

  const value = useMemo(() => ({ reduced, userOff, setUserOff, mobile, ready }), [reduced, userOff, setUserOff, mobile, ready]);
  return <MotionCtx.Provider value={value}>{children}</MotionCtx.Provider>;
}

let refreshCall: gsap.core.Tween | null = null;
/** Debounced global refresh: pins created in any order are re-measured top-to-bottom (see refreshPriority). */
export function refreshScroll() {
  refreshCall?.kill();
  refreshCall = gsap.delayedCall(0.15, () => {
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  });
}

/** Scroll to an element id, honouring smooth-scroll when active. */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const st = ScrollTrigger.getById(id);
  const lenis = (window as unknown as { __lenis?: Lenis }).__lenis;
  if (st) {
    if (lenis) lenis.scrollTo(st.start, { duration: 1.6 });
    else window.scrollTo({ top: st.start, behavior: "auto" });
  } else if (lenis) lenis.scrollTo(el, { duration: 1.6 });
  else el.scrollIntoView({ behavior: "auto" });
  el.focus?.({ preventScroll: true });
}

export { gsap, ScrollTrigger, SplitText };
