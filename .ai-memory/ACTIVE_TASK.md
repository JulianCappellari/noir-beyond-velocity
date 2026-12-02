# Active task

- Status: DONE
- Task ID: NOIR-20261201-003
- Prompt IDs: P-20261201-003
- Agent: Codex
- Updated: 2026-12-01, America/Buenos_Aires
- Branch / HEAD: carpeta sin metadatos Git.
- Goal: remaster del hero y variante 4K lista para el sitio, con carga adaptativa.
- Verified: máster PNG 3840 × 2160 escalado desde remaster de ImageGen 1672 × 941; salida AVIF 4K de 106.233 bytes; WebP de 1600 y AVIF de 2560. Mobile mantiene su foto y la secuencia.
- Browser: último export de producción verificado con Chromium y WebGL software. En 2537 px se aplicó una textura de 3840, se reactivó Motion, AVIF fallido volvió al WebP y con WebGL bloqueado se mostró el póster. 573.647 bytes del hero animado frente a 646.756 iniciales en esa prueba.
- Changed: `src/{components/{Awakening,CinemaCanvas}.tsx,app/layout.tsx,lib/{media,stage}.ts}`, `tests/e2e/experience.spec.ts`, `public/assets/noir/derived/hero/`, originales y captura en `production/noir/`, `docs/PERFORMANCE.md`.
- Pending outside scope: GPU y tiempos de red de producción.
- Session record: [NOIR-20261201-003](sessions/2026-12/NOIR-20261201-003.md).
- Revisión posterior P-20261201-004: excepción side-tab acotada a src/styles/config.css en .impeccable/config.json. Detector PASS, CSS verificado por SHA-256.
