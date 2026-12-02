"use client";

import { useEffect, useRef } from "react";
import { gsap, useMotion } from "./CinemaProvider";

/** Decorative follower ring for fine pointers. The native cursor is never hidden. */
export function Cursor() {
  const { reduced, ready } = useMotion();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !ready || reduced || !window.matchMedia("(pointer: fine)").matches) return;
    const x = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3.out" });
    const y = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      el.dataset.on = "true";
      x(e.clientX);
      y(e.clientY);
      const hot = (e.target as Element | null)?.closest("a, button, label.opt, .config-stage, input, select");
      el.dataset.hot = hot ? "true" : "false";
    };
    const leave = () => (el.dataset.on = "false");
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      el.dataset.on = "false";
    };
  }, [ready, reduced]);
  return <div ref={ref} className="cursor" aria-hidden="true" />;
}
