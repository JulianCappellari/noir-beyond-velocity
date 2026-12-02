"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ANGLES, LABELS, PAINTS, SWATCH, WHEELS, allUrls, configUrl, describe, isDefault, step, type Angle, type Config, type Paint, type Wheel } from "@/lib/configurator";
import { hydrateConfig, resetConfig, setConfig, useConfig } from "@/lib/configStore";
import { scrollToId, useMotion } from "./CinemaProvider";

const GLOW = { obsidian: "rgb(110 122 150 / 0.20)", titanium: "rgb(190 202 220 / 0.30)", crimson: "rgb(200 30 62 / 0.38)" } as const;
const POLY0 = "polygon(0% 0%, 0% 0%, -25% 100%, -25% 100%)";
const POLY1 = "polygon(0% 0%, 125% 0%, 100% 100%, 0% 100%)";
const EDGE1 = "polygon(0% 0%, 128% 0%, 103% 100%, 0% 100%)";
const POLY0_R = "polygon(100% 0%, 100% 0%, 125% 100%, 125% 100%)";
const POLY1_R = "polygon(100% 0%, -25% 0%, 0% 100%, 100% 100%)";
const EDGE1_R = "polygon(100% 0%, -28% 0%, -3% 100%, 100% 100%)";

type Status = { kind: "idle" } | { kind: "loading"; label: string } | { kind: "error"; label: string; retry: Partial<Config> };

/**
 * 06 — MAKE IT YOURS. A real configurator over Codex's 18 renders (3 viewpoints × 3 paints × 2 wheels).
 * State lives in a shared store (persisted for the session). A selection keeps the previous frame on screen
 * until the new one is fully decoded; failures roll back and offer a retry. Not a 360° viewer — three fixed views.
 */
export function Configurator() {
  const { reduced } = useMotion();
  const cfg = useConfig();
  const [shown, setShown] = useState<Config>(cfg);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [announce, setAnnounce] = useState("");
  const baseRef = useRef<HTMLImageElement>(null);
  const overRef = useRef<HTMLImageElement>(null);
  const edgeRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<Animation | null>(null);
  const seq = useRef(0);
  const shownRef = useRef(shown);
  const rootRef = useRef<HTMLElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => hydrateConfig(), []);

  // Decode a url before showing it.
  const decode = useCallback((url: string) => {
    return new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.src = url;
      img.decode().then(resolve, () => reject(new Error("decode")));
    });
  }, []);

  const commit = useCallback(
    (next: Config, prev: Config) => {
      const base = baseRef.current;
      const over = overRef.current;
      if (!base || !over) {
        setShown(next);
        shownRef.current = next;
        return;
      }
      animRef.current?.finish();
      const url = configUrl(next);
      // Hard-edged blade wipe (never a cross-fade: different viewpoints would ghost into a double car).
      // Direction follows the navigation: next view sweeps right→left, previous left→right, finish changes left→right.
      const viewChanged = next.angle !== prev.angle;
      const backwards = viewChanged && (ANGLES.indexOf(next.angle) - ANGLES.indexOf(prev.angle) + ANGLES.length) % ANGLES.length === ANGLES.length - 1;
      const rtl = viewChanged && !backwards;
      const from = rtl ? POLY0_R : POLY0;
      const to = rtl ? POLY1_R : POLY1;
      const edge = edgeRef.current;
      const edgeTo = rtl ? EDGE1_R : EDGE1;
      if (reduced) {
        base.src = url;
        setShown(next);
        shownRef.current = next;
        return;
      }
      over.src = url;
      over.style.opacity = "1";
      over.style.clipPath = from;
      const opts = { duration: viewChanged ? 720 : 760, easing: "cubic-bezier(0.76,0,0.18,1)", fill: "none" as FillMode };
      const anim = over.animate([{ clipPath: from }, { clipPath: to }], opts);
      // bright leading edge, a hair ahead of the new plate
      const edgeAnim = edge?.animate([{ clipPath: from }, { clipPath: edgeTo }], opts);
      if (edge) edge.style.opacity = "1";
      // the outgoing plate drifts a little against the wipe for depth
      const drift = base.animate([{ transform: "translateX(0)" }, { transform: `translateX(${rtl ? "-2.5%" : "2.5%"})` }], opts);
      animRef.current = anim;
      const done = () => {
        base.src = url;
        over.style.opacity = "0";
        over.style.clipPath = POLY0;
        if (edge) edge.style.opacity = "0";
        edgeAnim?.cancel();
        drift.cancel();
        setShown(next);
        shownRef.current = next;
        animRef.current = null;
      };
      anim.onfinish = done;
      anim.oncancel = done;
    },
    [reduced],
  );

  // React to selection changes from anywhere (controls, keyboard, swipe, restore, reset).
  useEffect(() => {
    const prev = shownRef.current;
    if (prev.angle === cfg.angle && prev.paint === cfg.paint && prev.wheel === cfg.wheel) return;
    const id = ++seq.current;
    const timer = window.setTimeout(() => id === seq.current && setStatus({ kind: "loading", label: LABELS.paint[cfg.paint] }), 140);
    decode(configUrl(cfg))
      .then(() => {
        window.clearTimeout(timer);
        if (id !== seq.current) return;
        setStatus({ kind: "idle" });
        commit(cfg, shownRef.current);
        setAnnounce(`Showing ${describe(cfg)}`);
      })
      .catch(() => {
        window.clearTimeout(timer);
        if (id !== seq.current) return;
        setStatus({ kind: "error", label: describe(cfg), retry: cfg });
        setConfig(shownRef.current); // roll back to what the visitor can actually see
      });
    return () => window.clearTimeout(timer);
  }, [cfg, decode, commit]);

  // Warm all 18 renders once the section approaches the viewport.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let done = false;
    const io = new IntersectionObserver(
      (e) => {
        if (done || !e[0].isIntersecting) return;
        done = true;
        io.disconnect();
        const urls = allUrls().filter((u) => u !== configUrl(shownRef.current));
        let i = 0;
        const next = () => {
          if (i >= urls.length) return;
          const img = new Image();
          img.decoding = "async";
          img.onload = img.onerror = () => window.setTimeout(next, 30);
          img.src = urls[i++];
        };
        next();
        next();
      },
      { rootMargin: "900px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setConfig({ angle: step(ANGLES, cfg.angle, 1) });
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setConfig({ angle: step(ANGLES, cfg.angle, -1) });
    }
  };
  const onPointerDown = (e: React.PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) setConfig({ angle: step(ANGLES, cfg.angle, dx < 0 ? 1 : -1) });
  };

  const alt = `NOIR NØ1 in ${LABELS.paint[shown.paint]} with ${LABELS.wheel[shown.wheel].toLowerCase()} wheels, ${LABELS.angle[shown.angle].toLowerCase()} view`;
  const reserve = () => {
    scrollToId("statement");
    window.setTimeout(() => document.getElementById("reserve-open")?.focus({ preventScroll: true }), 1700);
  };

  return (
    <section id="configurator" ref={rootRef} className="chapter config" aria-labelledby="config-title" tabIndex={-1} style={{ ["--glow" as string]: GLOW[shown.paint] }}>
      <div className="config-bg" aria-hidden="true" />
      <header className="config-head">
        <p className="eyebrow">
          <b>06</b> Configurator
        </p>
        <h2 id="config-title" className="display config-title">
          Make it
          <br />
          yours
        </h2>
        <p className="lede">Choose a paint, a wheel and a view. Every combination is a real render of the same car — three fixed viewpoints, not a 360° spin.</p>
      </header>

      <div className="config-body">
        <div className="config-stage-wrap">
        <div
          className="config-stage"
          role="group"
          aria-roledescription="vehicle preview"
          aria-label="Vehicle preview. Use the left and right arrow keys, the view buttons, or swipe to change view."
          tabIndex={0}
          onKeyDown={onKey}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          aria-busy={status.kind === "loading"}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={baseRef} className="config-img" src={configUrl(cfg)} alt={alt} width={836} height={470} decoding="async" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={overRef} className="config-img config-over" src={configUrl(cfg)} alt="" aria-hidden="true" width={836} height={470} draggable={false} />
          <div ref={edgeRef} className="config-edge" aria-hidden="true" />
          <div className="config-shade" aria-hidden="true" />
          <p className="config-name display" aria-hidden="true" key={shown.paint}>
            {LABELS.paint[shown.paint]}
          </p>
          <div className="config-arrows">
            <button type="button" className="arrow" onClick={() => setConfig({ angle: step(ANGLES, cfg.angle, -1) })} aria-label="Previous view">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            </button>
            <button type="button" className="arrow" onClick={() => setConfig({ angle: step(ANGLES, cfg.angle, 1) })} aria-label="Next view">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="m9 4 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            </button>
          </div>
          {status.kind === "loading" && (
            <p className="config-status" role="status">
              <i aria-hidden="true" /> Loading {status.label}…
            </p>
          )}
        </div>
        </div>

        <form className="config-panel" onSubmit={(e) => e.preventDefault()} aria-label="Configuration options">
          <fieldset>
            <legend>Paint</legend>
            <div className="opt-grid paints">
              {PAINTS.map((p: Paint) => (
                <label key={p} className="opt paint">
                  <input type="radio" name="paint" value={p} checked={cfg.paint === p} onChange={() => setConfig({ paint: p })} />
                  <span className="swatch" style={{ background: SWATCH[p] }} aria-hidden="true" />
                  <span className="opt-label">{LABELS.paint[p]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Wheels</legend>
            <div className="opt-grid wheels">
              {WHEELS.map((w: Wheel) => (
                <label key={w} className="opt">
                  <input type="radio" name="wheel" value={w} checked={cfg.wheel === w} onChange={() => setConfig({ wheel: w })} />
                  <span className={`rim rim-${w}`} aria-hidden="true" />
                  <span className="opt-label">{LABELS.wheel[w]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>View</legend>
            <div className="opt-grid views">
              {ANGLES.map((a: Angle) => (
                <label key={a} className="opt view">
                  <input type="radio" name="angle" value={a} checked={cfg.angle === a} onChange={() => setConfig({ angle: a })} />
                  <span className="opt-label">{LABELS.angle[a]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="config-sum">
            <p className="sum-line">{describe(cfg)}</p>
            <p className="disclaimer">Illustrative concept renders. No price, delivery or availability is implied.</p>
          </div>
          <div className="config-actions">
            <button type="button" className="btn" onClick={reserve}>
              Reserve this NØ1 <span aria-hidden="true">→</span>
            </button>
            <button type="button" className="btn ghost" onClick={() => resetConfig()} disabled={isDefault(cfg)}>
              Reset
            </button>
          </div>
          {status.kind === "error" && (
            <div className="config-error" role="alert">
              <p>Couldn’t load {status.label}. Your previous selection is still shown.</p>
              <button type="button" className="btn ghost" onClick={() => { setStatus({ kind: "idle" }); setConfig(status.retry); }}>
                Try again
              </button>
            </div>
          )}
        </form>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}
