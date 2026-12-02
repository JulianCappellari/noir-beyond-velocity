# Project Context — NOIR

- Memory schema: 2.0
- Updated: 2026-12-01, America/Buenos_Aires
- Last agent: Codex
- Branch/HEAD: UNKNOWN; sin metadatos Git en la carpeta comprobada.
- Evidence freshness: VERIFIED tras la producción y QA de medios.

## Purpose and scope
NOIR — Beyond Velocity es una campaña ficticia para el hiperdeportivo eléctrico conceptual NØ1. Esta fase entrega producción audiovisual y contrato de integración para Claude Code.

## Current implementation status
123 medios de siete capítulos disponibles en `public/assets/noir/`, con seis MP4, configurador de 18 variantes, secuencia de revelación y diagramas. Ver [PROJECT_STATE.md](PROJECT_STATE.md).

## Confirmed stack, versions, commands
Python 3.12.4, Pillow 13.0.0, NumPy 2.2.4, SciPy 1.15.2 y FFmpeg/FFprobe 9.0.2. Las placas se generaron con ImageGen integrado. Comandos de reconstrucción en [contrato de integración](../docs/production/CLAUDE_HANDOFF.md).

## Architecture and navigation
- `production/noir/` contiene placas originales, fuentes de gráficos, recetas, fotogramas clave y evidencias.
- `public/assets/noir/` contiene los medios que consume Claude Code y su índice `media.json`.
- `docs/production/` contiene dirección artística, biblia, storyboard, tomas, inventario, QA y contrato.

## Critical security and business invariants
El vehículo, el circuito y las especificaciones son ficticios. Mantener una única identidad entre las placas, conservar las fuentes fuera de la publicación y usar la matriz exacta del configurador. Queda bloqueada una representación 3D real por tooling y malla disponible.

## Active work and continuity
Ver [ACTIVE_TASK.md](ACTIVE_TASK.md) y [LATEST_HANDOFF.md](handoffs/LATEST_HANDOFF.md).

## Remaster del hero y estado verificado del sitio

La fase de integración posterior creó la landing Next.js 16 con siete capítulos, configurador y export estático en `out/`. En NOIR-20261201-003 se incorporó el hero de hasta 3840 × 2160. `src/lib/media.ts` contiene el contrato de derivados de la app, y `public/assets/noir/media.json` conserva el inventario de producción original. Ver [rendimiento del hero](../docs/PERFORMANCE.md).
