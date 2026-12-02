"use client";

import { useEffect, useRef, useState } from "react";
import { media } from "@/lib/media";
import { describe } from "@/lib/configurator";
import { useConfig } from "@/lib/configStore";
import { range, smooth } from "@/lib/sequence";
import { CinemaCanvas, type CinemaHandle } from "./CinemaCanvas";
import { refreshScroll, gsap, SplitText, scrollToId, useMotion } from "./CinemaProvider";

const COUNTRIES = ["Argentina", "Australia", "Brazil", "Canada", "France", "Germany", "Italy", "Japan", "Mexico", "Spain", "United Arab Emirates", "United Kingdom", "United States", "Other"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Errors = Partial<Record<"name" | "email" | "country" | "consent", string>>;

/**
 * 07 — THE FINAL STATEMENT
 * The camera pulls back from the lit tail (scroll-scrubbed shader zoom + frame blend), the signature
 * "BEYOND VELOCITY" lands in masked characters, and the interest form — a clearly-labelled demo — opens.
 */
export function Statement() {
  const { reduced, mobile } = useMotion();
  const root = useRef<HTMLElement>(null);
  const cv = useRef<CinemaHandle>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState<"idle" | "ready" | "failed">("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState<null | { name: string }>(null);
  const cfg = useConfig();
  const urls = mobile === null ? [] : [...(mobile ? media.final.keysMobile : media.final.keysDesktop)];

  useEffect(() => {
    if (reduced || mobile === null || status !== "ready" || !root.current) return;
    const el = root.current;
    const S = { q: 0 };
    const draw = () => {
      const q = S.q;
      cv.current?.draw(q, {
        zoom: (mobile ? 1.55 : 1.42) - (mobile ? 0.37 : 0.42) * smooth(0, 0.8, q),
        cx: mobile ? 0.45 : 0.62,
        cy: 0.58,
        sweep: range(q, 0, 0.35) * 1.4 - 0.2,
        sweepAmt: 0.85 * (1 - smooth(0.3, 0.4, q)),
        vignette: 0.55 + 0.25 * smooth(0.5, 1, q),
        exposure: 1 - 0.1 * smooth(0.6, 1, q),
        fade: 1 - smooth(0, 0.08, q),
        aberr: 0.0012 * (1 - smooth(0, 0.5, q)),
      });
    };
    const ctx = gsap.context(() => {
      const bey = new SplitText(".st-line", { type: "words,chars", mask: "chars", aria: "none" });
      gsap.set(bey.chars, { yPercent: 118 });
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          id: "statement",
          trigger: el.querySelector(".st-run")!,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.7,
          refreshPriority: 2,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            S.q = self.progress;
            draw();
          },
        },
      });
      tl.fromTo(".st-eyebrow", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.12, ease: "power2.out" }, 0.1)
        .to(bey.chars, { yPercent: 0, duration: 0.3, ease: "expo.out", stagger: 0.025 }, 0.2)
        .fromTo(".st-sub", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.2, ease: "power2.out" }, 0.5)
        .fromTo(".st-cta", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.2, ease: "power2.out" }, 0.62)
        .fromTo(".st-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.3, ease: "power2.out" }, 0.45);
      draw();
      return () => bey.revert();
    }, root);
    refreshScroll();
    return () => {
      ctx.revert();
      refreshScroll();
    };
  }, [reduced, mobile, status]);

  useEffect(() => {
    if (status === "failed") document.documentElement.classList.add("cv-failed");
  }, [status]);

  const open = () => {
    setErrors({});
    setDone(null);
    dialog.current?.showModal();
  };
  const close = () => {
    dialog.current?.close();
    opener.current?.focus();
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const email = String(f.get("email") ?? "").trim();
    const country = String(f.get("country") ?? "");
    const consent = f.get("consent") === "on";
    const next: Errors = {};
    if (name.length < 2 || name.length > 80) next.name = "Enter your name (2–80 characters).";
    if (!EMAIL.test(email) || email.length > 120) next.email = "Enter a valid email address, like name@example.com.";
    if (!COUNTRIES.includes(country)) next.country = "Choose a country or region.";
    if (!consent) next.consent = "Please confirm you understand this is a demonstration.";
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      (e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }
    // Demo only: deliberately no network request, no storage.
    setDone({ name });
  };

  return (
    <section id="statement" ref={root} className="chapter statement" aria-labelledby="st-title" tabIndex={-1}>
      <div className="st-run">
      <div className="pin st-pin">
        <div className="st-media">
          <CinemaCanvas
            ref={cv}
            urls={urls}
            still={media.final.desktop}
            stillMobile={media.final.mobile}
            disabled={reduced || mobile === null}
            alt="NOIR NØ1 from the rear three-quarter in low key light: three crimson light strokes per corner above a vented carbon diffuser"
            dprCap={1.75}
            base={{ anchor: mobile ? 0.5 : 0.62 }}
            sharp
            onStatus={setStatus}
          />
          <div className="st-scrim" aria-hidden="true" />
        </div>
        <div className="st-copy">
          <p className="eyebrow st-eyebrow">
            <b>07</b> The final statement
          </p>
          <h2 id="st-title" className="display st-title" aria-label="Beyond Velocity">
            <span className="st-line">Beyond</span>
            <span className="st-line">Velocity</span>
          </h2>
          <span className="st-rule" aria-hidden="true" />
          <p className="st-sub lede">NOIR NØ1. A fictional hypercar, built as a real experience. If it existed, this is where you would raise your hand.</p>
          <div className="st-cta">
            <button id="reserve-open" ref={opener} type="button" className="btn" onClick={open}>
              Register your interest
            </button>
            <button type="button" className="btn ghost" onClick={() => scrollToId("configurator")}>
              Back to the configurator
            </button>
          </div>
        </div>
      </div>
      </div>

      <footer className="st-foot">
        <div className="st-foot-inner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={media.engineering.emblem} alt="" width={96} height={96} className="st-emblem" aria-hidden="true" />
          <p>
            <strong>NOIR — Beyond Velocity.</strong> NØ1 is a fictional vehicle created for a portfolio showcase. All performance figures are narrative design targets. No product, price or delivery is offered, and the interest form is a demonstration that sends nothing.
          </p>
          <p className="disclaimer">Imagery produced for this project with generative tools and composited locally. © 2026 — concept work.</p>
        </div>
      </footer>

      <dialog ref={dialog} className="reserve" aria-labelledby="reserve-title" onClose={() => opener.current?.focus()} onClick={(e) => e.target === dialog.current && close()}>
        <div className="reserve-card">
          <button type="button" className="reserve-x" onClick={close} aria-label="Close dialog">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" stroke="currentColor" strokeWidth="2" /></svg>
          </button>
          <p className="demo-banner" role="note">
            <b>Demonstration only.</b> This form does not send, store or reserve anything.
          </p>
          {done ? (
            <div className="reserve-done" role="status">
              <h3 id="reserve-title" className="display">
                Thank you, {done.name}.
              </h3>
              <p>If NØ1 were real, we would write to you about: <strong>{describe(cfg)}</strong>.</p>
              <p className="disclaimer">Nothing was transmitted or saved. Close this window to keep exploring.</p>
              <button type="button" className="btn" onClick={close}>
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate aria-describedby={Object.keys(errors).length ? "form-errors" : undefined}>
              <h3 id="reserve-title" className="display">
                Register your interest
              </h3>
              <p className="reserve-config">
                Your configuration: <strong>{describe(cfg)}</strong>
              </p>
              {Object.keys(errors).length > 0 && (
                <p id="form-errors" className="form-errors" role="alert">
                  Please fix {Object.keys(errors).length} field{Object.keys(errors).length > 1 ? "s" : ""} below.
                </p>
              )}
              <div className="field">
                <label htmlFor="f-name">Full name</label>
                <input id="f-name" name="name" type="text" autoComplete="name" maxLength={80} required aria-invalid={!!errors.name} aria-describedby={errors.name ? "e-name" : undefined} />
                {errors.name && <p id="e-name" className="err">{errors.name}</p>}
              </div>
              <div className="field">
                <label htmlFor="f-email">Email</label>
                <input id="f-email" name="email" type="email" autoComplete="email" maxLength={120} required aria-invalid={!!errors.email} aria-describedby={errors.email ? "e-email" : undefined} />
                {errors.email && <p id="e-email" className="err">{errors.email}</p>}
              </div>
              <div className="field">
                <label htmlFor="f-country">Country or region</label>
                <select id="f-country" name="country" defaultValue="" required aria-invalid={!!errors.country} aria-describedby={errors.country ? "e-country" : undefined}>
                  <option value="" disabled>
                    Select…
                  </option>
                  {COUNTRIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                {errors.country && <p id="e-country" className="err">{errors.country}</p>}
              </div>
              <div className="field check">
                <input id="f-consent" name="consent" type="checkbox" aria-invalid={!!errors.consent} aria-describedby={errors.consent ? "e-consent" : undefined} />
                <label htmlFor="f-consent">I understand NØ1 is fictional and this form is a demonstration.</label>
                {errors.consent && <p id="e-consent" className="err">{errors.consent}</p>}
              </div>
              <button type="submit" className="btn">
                Submit (demo)
              </button>
            </form>
          )}
        </div>
      </dialog>
    </section>
  );
}
