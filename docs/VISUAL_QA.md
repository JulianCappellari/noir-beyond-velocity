# Visual QA — rubric S1–S12 / D1–D10

Evidence: `docs/visual-review/` — `desktop/` and `mobile/` (per chapter: `sheet-<chapter>.png` = 6 progress samples; individual PNGs alongside), `states/` (configurator default / mid-transition / crimson+machined / rear / titanium side, mobile configurator, menu, dialog errors, no-WebGL, no-JS, reduced motion desktop+mobile, tablet 820×1180). Captured with Chrome headless + SwiftShader. Rounds executed: 3 (pin-order/refresh bug, tall-screen fit + clipped words, sticky pinning + CLS). Files were opened and inspected.

| # | Result | Note |
|---|---|---|
| S1 protagonist | cumple | Car dominates every chapter |
| S2 composition | cumple | Asymmetric title blocks, outlined words behind the car, drawn-sheet layout |
| S3 hierarchy | cumple | Single primary CTA per scene |
| S4 type | cumple | Condensed display vs Geist body, extreme scale contrast |
| S5 colour/contrast | cumple | axe (WCAG 2.2 AA tags) 0 serious/critical on both editions; signal red text-safe |
| S6 spacing | cumple | Shared `--pad` gutter |
| S7 asset quality | cumple* | Codex plates are photographic; no primitives. *Zoomed macros (≤2×) are softer on ≥1920 px screens |
| S8 integration | cumple | One light/palette across plates |
| S9 identity | cumple | Blade/45° system |
| S10 pertinence | cumple | Brief's pertinence test |
| S11 legibility | cumple | No info text < 13 px; body ≥ 16 px |
| S12 variety | cumple | Seven distinct transition grammars (see `MOTION.md`) |
| D1 continuity | cumple | Black-dip cuts between chapters are deliberate; ch.04 cut is authored (seam + shutters) |
| D2 motion quality | cumple | Expo/power easing, staggered masks, scrubbed |
| D3 interaction | cumple | Jump buttons, motion toggle, configurator by mouse/touch/keyboard |
| D4 camera | cumple | Every move targets a feature |
| D5 legibility in motion | cumple | Mid-animation char/line masks are intentional |
| D6 overlaps | cumple | Round 4: stronger header gradient dims titles that slide under it while a chapter scrolls out |
| D7 layout stability | cumple | CLS 0 / 0.001 |
| D8 screen sizes | cumple | 1440, 820, 390 inspected; tall screens width-fit with extended studio |
| D9 reduced motion | cumple | Static editions verified (screens + e2e) |
| D10 performance in motion | **NOT conclusive** | Software GL only (see PERFORMANCE.md); no real GPU/phone |

Blockers open: **0**. Quality issues open: none besides D10; mobile hero car enlarged 14% in round 4; full-page screenshots of static edition show lazy macros blank (capture artefact; lazy-loaded images load on scroll).
Not verified: screen-reader pass (NVDA/VoiceOver), Safari/Firefox, real devices, throttled network.
