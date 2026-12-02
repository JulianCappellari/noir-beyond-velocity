"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { FrameBank, Stage, defaultState, type StageState } from "@/lib/stage";
import { framePair } from "@/lib/sequence";

export type CinemaHandle = {
  /** Draw at sequence progress p (0..1) with optional shader overrides. Cheap; safe to call on every scroll tick. */
  draw: (p: number, patch?: Partial<StageState>) => void;
  /** Index of the frame the hero timeline should have warmed. */
  warm: (p: number) => void;
  bank: FrameBank | null;
};

type Props = {
  urls: string[];
  /** Static still shown until WebGL is ready, and permanently if WebGL fails (also the no-JS image). */
  still: string;
  stillMobile?: string;
  /** Optional responsive desktop photos reused as the last frame of the reveal. */
  desktopFinalStills?: readonly { media: string; src: string }[];
  /** Zero-based index at which the desktop reveal settles into the final still. */
  stillFromFrame?: number;
  disabled?: boolean;
  /** default shader state merged under every draw (e.g. anchor for tall screens) */
  base?: Partial<StageState>;
  /** key-frame sequences with different framings: shorten the crossfade and dip the exposure to avoid double-exposure ghosts */
  sharp?: boolean;
  alt: string;
  decorative?: boolean;
  className?: string;
  priority?: boolean;
  dprCap?: number;
  onStatus?: (s: "ready" | "failed") => void;
  imgClassName?: string;
};

/** Canvas + <img> fallback stack. The <img> is the source of truth for assistive tech and no-WebGL environments. */
export const CinemaCanvas = forwardRef<CinemaHandle, Props>(function CinemaCanvas(
  { urls, still, stillMobile, desktopFinalStills, stillFromFrame, disabled, base, sharp, alt, decorative, className = "", priority, dprCap, onStatus, imgClassName = "" },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stillRef = useRef<HTMLImageElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const bankRef = useRef<FrameBank | null>(null);
  const last = useRef<{ p: number; patch?: Partial<StageState> } | null>(null);
  const [state, setState] = useState<"idle" | "ready" | "failed">("idle");
  const [useAvif, setUseAvif] = useState(true);
  const bindStill = useCallback((photo: HTMLImageElement | null) => {
    stillRef.current = photo;
    // A failed AVIF request can precede hydration and its onError listener.
    if (desktopFinalStills && photo?.complete && photo.naturalWidth === 0) setUseAvif(false);
  }, [desktopFinalStills]);
  const urlKey = urls.join("|");
  const baseRef = useRef<Partial<StageState> | undefined>(base);
  baseRef.current = base;
  const sharpRef = useRef(!!sharp);
  sharpRef.current = !!sharp;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || disabled) return;
    let stage: Stage;
    try {
      stage = new Stage(canvas, dprCap);
    } catch {
      setState("failed");
      onStatus?.("failed");
      return;
    }
    stage.onLost = () => {
      setState("failed");
      onStatus?.("failed");
    };
    const bank = new FrameBank(urls);
    stageRef.current = stage;
    bankRef.current = bank;
    let alive = true;
    const first = bank.load(0);
    first.then((img) => {
      if (!alive) return;
      if (!img) {
        setState("failed");
        onStatus?.("failed");
        return;
      }
      stage.setSlot(0, "0", img);
      stage.setSlot(1, "0", img);
      setState("ready");
      onStatus?.("ready");
      if (last.current) api.draw(last.current.p, last.current.patch);
    });
    const ro = new ResizeObserver(() => last.current && api.draw(last.current.p, last.current.patch));
    ro.observe(canvas);

    const api = {
      draw(p: number, patch?: Partial<StageState>) {
        last.current = { p, patch };
        const s = stageRef.current;
        if (!s || s.lost) return;
        const { a, b, t } = framePair(p, bank.count);
        const photo = stillRef.current;
        if (stillFromFrame !== undefined && a >= stillFromFrame && photo?.complete && photo.naturalWidth >= 1600 &&
            Math.max(photo.naturalWidth, photo.naturalHeight) <= s.maxTextureSize) {
          // The final photo is already loaded by <picture>. Upload it to one texture slot.
          s.setSlot(0, photo.currentSrc, photo);
          s.render({ ...defaultState(), ...baseRef.current, ...patch, mix: 0 });
          bank.trim(a, 8);
          return;
        }
        const nearest = (i: number) => {
          for (let d = 0; d < bank.count; d++) {
            const lo = bank.get(i - d);
            if (lo) return { img: lo, i: i - d };
            const hi = bank.get(i + d);
            if (hi) return { img: hi, i: i + d };
          }
          return null;
        };
        bank.warm(a, 2);
        const A = bank.get(a) ? { img: bank.get(a)!, i: a } : nearest(a);
        const B = bank.get(b) ? { img: bank.get(b)!, i: b } : nearest(b);
        if (!A || !B) return;
        s.setSlot(0, String(A.i), A.img);
        s.setSlot(1, String(B.i), B.img);
        // if we substituted a neighbour, loading will complete later → redraw once
        if (A.i !== a || B.i !== b) {
          void Promise.all([bank.load(a), bank.load(b)]).then(() => alive && last.current && api.draw(last.current.p, last.current.patch));
        }
        let mix = A.i === a && B.i === b ? t : 0;
        let dip = 1;
        if (sharpRef.current) {
          mix = mix * mix * (3 - 2 * mix);
          mix = mix * mix * (3 - 2 * mix);
          dip = 1 - 0.35 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
        }
        const merged = { ...defaultState(), ...baseRef.current, mix, ...patch };
        merged.exposure *= dip;
        s.render(merged);
        bank.trim(a, 8);
      },
      warm(p: number) {
        bank.warm(framePair(p, bank.count).a, 3);
      },
    };
    handleRef.current = { ...api, bank };
    // warm everything gently once idle so scrubbing is stutter-free
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 400));
    idle(() => {
      if (!alive) return;
      for (let i = 0; i < (stillFromFrame ?? bank.count); i += 1) void bank.load(i);
    });
    return () => {
      alive = false;
      ro.disconnect();
      stage.dispose();
      bank.dispose();
      stageRef.current = null;
      bankRef.current = null;
      handleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey, dprCap, disabled, stillFromFrame]);

  const handleRef = useRef<CinemaHandle | null>(null);
  useImperativeHandle(
    ref,
    () => ({
      draw: (p, patch) => {
        last.current = { p, patch };
        handleRef.current?.draw(p, patch);
      },
      warm: (p) => handleRef.current?.warm(p),
      get bank() {
        return bankRef.current;
      },
    }),
    [],
  );

  const displayState = disabled ? "idle" : state;
  return (
    <div className={`cinema-stack ${className}`} data-state={displayState}>
      <picture>
        {stillMobile && <source media="(max-width: 767px)" srcSet={stillMobile} />}
        {useAvif && desktopFinalStills?.map(({ media, src }) => <source key={src} media={media} srcSet={src} type="image/avif" />)}
        <img
          ref={bindStill}
          className={`cinema-still ${imgClassName}`}
          src={still}
          alt={decorative ? "" : alt}
          aria-hidden={decorative || undefined}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
          loading={priority ? "eager" : "lazy"}
          draggable={false}
          onLoad={stillFromFrame !== undefined ? () => {
            if (last.current) handleRef.current?.draw(last.current.p, last.current.patch);
          } : undefined}
          onError={useAvif && desktopFinalStills ? () => setUseAvif(false) : undefined}
        />
      </picture>
      <canvas ref={canvasRef} className="cinema-canvas" aria-hidden="true" data-ready={displayState === "ready" || undefined} />
    </div>
  );
});
