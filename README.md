# NOIR — Beyond Velocity

A cinematic, scroll-driven launch experience for **NOIR NØ1**, a *fictional* electric hypercar. Built as a portfolio showcase: one continuous narrative in seven chapters, a real configurator, and static/reduced-motion/no-WebGL/no-JS editions.

> The vehicle, its figures and the interest form are fictional. Specifications are narrative design targets (see `docs/production/VEHICLE_BIBLE.md`). The form is a demo: it performs **no network request and stores nothing**.

## Run

```powershell
npm install
npm run dev          # http://localhost:3000
npm run build        # static export → ./out
npm run start        # serves ./out on http://localhost:3100
npm run typecheck ; npm run lint ; npm test     # types, lint, unit tests
npm run e2e          # Playwright (needs `npm run build` first; uses system Chrome)
node scripts/capture.mjs desktop 1440 900       # visual QA captures → docs/visual-review/
node scripts/capture-states.mjs                 # configurator/dialog/fallback/tablet states
node scripts/measure.mjs                        # real measurements → docs/perf-results.json
```

## Deploy
`next build` produces a fully static site in `out/` (no server, no env vars, no secrets). Upload `out/` to any static host/CDN (Vercel, Netlify, Cloudflare Pages, S3+CloudFront, GitHub Pages at a domain root). Serve `/assets/noir/**` with long-lived `Cache-Control: public, max-age=31536000, immutable` and enable Brotli. Nothing has been deployed from this repo.

## Stack and why
| Choice | Reason |
|---|---|
| Next.js 16 (static export) + React 19 + TypeScript | Routing/SSR-rendered static HTML (real content without JS), typed code, zero server |
| GSAP + ScrollTrigger + SplitText, Lenis | Scroll-scrubbed timelines, text choreography, smooth scroll (Lenis off in reduced motion) |
| **Raw WebGL** (one quad, one shader) | Assets are photographic plates — no mesh exists, so Three.js/R3F would add ~600 KB for nothing (`src/lib/stage.ts`) |
| Tailwind 4 (preflight) + hand-written CSS | Bespoke art direction; no UI kit — avoids a generic look |
| Not used (evaluated) | R3F/Drei/Spline (no 3D asset), Rive (no authored state machine), React Bits/Aceternity/Magic UI (would dilute the identity) |

## Structure
`src/components/` one file per chapter · `src/lib/stage.ts` WebGL stage + frame bank · `src/lib/configurator.ts` pure model (unit tested) · `src/lib/configStore.ts` shared persisted state · `public/assets/noir/` Codex production (+ `derived/`, see `docs/MOTION.md`) · `docs/` product, design, storyboard, QA, performance.
