# Performance report

**Conditions (all numbers):** Chrome stable, headless, Windows 11, **software WebGL (SwiftShader, no GPU)**, static build served from localhost (no network throttling, no CPU throttling), single run per viewport, produced by `scripts/measure.mjs` → `docs/perf-results.json`. Software rendering is far slower than a real GPU for the shader, so frame times below are a **pessimistic bound, not a 60 FPS claim**. No real-device (phone/GPU) measurement was done → **NOT_RUN**.

| Metric | Desktop 1440×900 | Mobile 390×844 |
|---|---|---|
| Initial load transfer (after 7 s idle) | 1,773 KB / 66 req | 1,215 KB / 54 req |
| DOMContentLoaded / load | 22 ms / 144 ms | 21 ms / 129 ms |
| LCP | 540 ms | 4,028 ms ¹ |
| CLS (initial load) | 0 | 0 |
| CLS added during a full scripted scroll | 0.001 | 0 |
| Frame interval during scripted scroll (software GL): p50 / p95 / p99 | 25 / 138 / 296 ms | 12.4 / 33 / 58 ms |
| Frames > 50 ms | 162 of 898 | 35 of 2,787 |
| JS heap | ~7 MB | ~7 MB |

¹ Mobile LCP is the lede paragraph, which the authored intro reveals at ~3 s on purpose (`html.cinema .hero-reveal`); with motion off, or without JS, text paints immediately.

**Bundle (all chunks, production):** JS 779 KB raw / 248 KB gzip (Next runtime + React + GSAP core/ScrollTrigger/SplitText + Lenis + app); CSS 49 KB / 11 KB gzip. No Three.js.

**What was done:** raw WebGL (no scene graph); on-demand rendering (no idle loop; the performance chapter alone runs a ticker while on screen); DPR caps 1.5–1.75; texture slots limited to 2 and frame bank trims decoded frames; contexts disposed on unmount; images `loading=lazy`/`decoding=async`, only the hero poster is `fetchpriority=high` and preloaded; hero frames and configurator renders warm progressively (idle/IntersectionObserver); pre-optimised WebP/MP4 from the production pack (MP4s are *not* downloaded — frames replace them; they are retained as assets); sticky pinning instead of JS pin (CLS 9.8 → ~0); transform/opacity/clip-path animation only (the one `left` animation was found by layout-shift attribution and replaced).

**Known gaps:** no Lighthouse/INP run; no throttled-network test; hero frame preloading makes the first desktop load ~1.8 MB (could be reduced by warming fewer frames on slow connections via `navigator.connection.saveData`, not implemented).

## Hero remaster · 2026-12-01

El hero selecciona un solo recurso estático dentro de `<picture>`. En escritorio, WebGL reutiliza esa foto cuando termina de revelarse la carrocería. El canvas mantiene su límite de DPR y comprueba que la textura quepa en la GPU. El prefijo de la secuencia sigue usando los fotogramas originales, y el tramo estabilizado se pide bajo demanda si la foto no está disponible.

| Recurso de hero | Dimensiones | Bytes |
|---|---:|---:|
| WebP desktop y respaldo de AVIF | 1600 × 900 | 64.212 |
| AVIF de pantalla intermedia | 2560 × 1440 | 74.142 |
| AVIF 4K | 3840 × 2160 | 106.233 |
| WebP original móvil | 864 × 1152 | 29.230 |

Comparación en Chromium con WebGL de software, rutas resueltas desde el export local y caché de navegador nueva por instancia. Se cuentan bytes de los archivos únicos del hero durante la apertura, incluidos sus fotogramas. No son mediciones de red ni de toda la aplicación.

| Hero | Antes | Remaster |
|---|---:|---:|
| Escritorio de 1440 px con animación | 646.756 | 531.626–554.008 |
| Escritorio de 2537 px con animación | 646.756 | 573.647–596.029 |
| Escritorio de 2537 px en modo estático | 89.566 | 106.233 |
| Móvil de 390 px en modo estático | 29.230 | 29.230 |

El máster PNG 4K está en `production/noir/masters/`. Se produjo escalando el remaster de ImageGen de 1672 × 941. [Captura del hero integrado](../production/noir/review/hero-remaster-2537.png).
