# Latest handoff
- From: Claude Code · To: any agent · 2026-12-01 · No git repo.
- Done: Next 16 static site. Chapters in src/components/*. WebGL stage = src/lib/stage.ts (raw WebGL, no three.js, deliberate). Pinning is CSS sticky (--run per section in base.css); ScrollTrigger only reads progress (JS pin caused CLS ~9.8).
- Invariants: configurator = 18 Codex renders, state in src/lib/configStore.ts (sessionStorage, sanitised); reservation form sends nothing; all specs fictional.
- Gotchas: SplitText on spans needs aria:"none" (axe); `cy` in StageState is top-left based; hero static beat lives in .hero-beat-static; e2e needs `npm run build` first (serves ./out on :3100).
- Open: D6 header overlap on scroll-out, D10 real GPU FPS NOT_RUN, mobile hero car small, no Safari/Firefox/screen-reader tests, nothing deployed.

## 2026-12-01 · Hero 4K

- From: Codex · To: next agent · Task NOIR-20261201-003 · DONE.
- Hero estático adaptable entre WebP 1600, AVIF 2560 y AVIF 3840. Reutilizar el `picture` como textura del tramo final solo en desktop y respetar `MAX_TEXTURE_SIZE` y DPR. Mobile mantiene fuente y secuencia previa.
- Fuente del remaster en `production/noir/sources/awakening-remaster.png` y máster 4K en `production/noir/masters/awakening-4k.png`. Derivados en `public/assets/noir/derived/hero/`.
- PASS: Chromium local con rutas del export, transiciones de Motion, fallback de AVIF que falla antes de hidratar, ausencia de WebGL, selección responsive y recurso 4K en GPU de software. Se reforzó el test de Motion para pedir canvas y póster visibles en los estados correctos.
- El benchmark se refiere a archivos del hero, no a la latencia ni al total del sitio. Ver [docs/PERFORMANCE.md](../../docs/PERFORMANCE.md). Medición GPU de dispositivo y despliegue anteriores siguen fuera del alcance.
- Session: [NOIR-20261201-003](../sessions/2026-12/NOIR-20261201-003.md).
- Hook visual P-20261201-004: el borde rojo del configurador es señal de fallo. Se conserva y se exceptuó side-tab únicamente en src/styles/config.css mediante Impeccable.
