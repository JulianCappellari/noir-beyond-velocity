"use client";

import { useEffect, useRef, useState } from "react";
import { chapters, media } from "@/lib/media";
import { scrollToId, useMotion } from "./CinemaProvider";

export function Header() {
  const { reduced, userOff, setUserOff } = useMotion();
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const beam = useRef<HTMLDivElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    let raf = 0;
    const calc = () => {
      raf = 0;
      const y = window.scrollY;
      const mid = y + window.innerHeight * 0.5;
      let idx = 0;
      chapters.forEach((c, i) => {
        const el = document.getElementById(c.id);
        if (!el) return;
        const host = el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el;
        const top = host.getBoundingClientRect().top + y;
        if (mid >= top) idx = i;
      });
      setActive((p) => (p === idx ? p : idx));
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (beam.current) beam.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(calc);
    };
    calc();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    firstLink.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuBtn.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    window.setTimeout(() => scrollToId(id), 60);
  };

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="beam" ref={beam} aria-hidden="true" />
      <header className="site-header">
        { }
        <a className="brand" href="#awakening" aria-label="NOIR — back to start" onClick={(e) => { e.preventDefault(); go("awakening"); }}>
          <img src={media.engineering.wordmark} alt="NOIR" width={355} height={88} />
        </a>
        <p className="header-chapter" aria-live="off">
          <b>{chapters[active].n}</b>
          {chapters[active].title}
        </p>
        <div className="header-actions">
          <button
            className="chip"
            aria-pressed={!reduced}
            onClick={() => setUserOff(!userOff)}
            title="Turn cinematic scroll effects on or off"
            disabled={false}
          >
            <i aria-hidden="true" /> Motion {reduced ? "off" : "on"}
          </button>
          <button ref={menuBtn} className="chip" aria-expanded={open} aria-controls="chapter-menu" onClick={() => setOpen((o) => !o)}>
            <i aria-hidden="true" /> {open ? "Close" : "Chapters"}
          </button>
        </div>
      </header>

      <nav id="chapter-menu" className="chapter-menu" data-open={open} aria-label="Chapters" inert={!open}>
        <ol>
          {chapters.map((c, i) => (
            <li key={c.id}>
              <a ref={i === 0 ? firstLink : undefined} href={`#${c.id}`} aria-current={active === i} onClick={(e) => { e.preventDefault(); go(c.id); }}>
                <span>{c.n}</span>
                {c.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <nav className="rail" aria-label="Chapter rail">
        {chapters.map((c, i) => (
          <a key={c.id} href={`#${c.id}`} aria-current={active === i} aria-label={`${c.n} ${c.title}`} onClick={(e) => { e.preventDefault(); go(c.id); }}>
            <span aria-hidden="true">
              {c.n} · {c.title}
            </span>
          </a>
        ))}
      </nav>
    </>
  );
}
