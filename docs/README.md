# Documentación interna del repo

Documentación técnica que vive **junto al código** de Vaulto: decisiones de arquitectura (ADRs), runbooks y notas operativas que cambian al mismo ritmo que el repo.

> La documentación de **producto** (brief, análisis de mercado, brandbook, roadmap) vive en el repo aparte [`docs`](https://github.com/FPI-App/docs), no aquí.

## Contenido

- `ROADMAP.md` — fases de trabajo vigentes (milestones y decisiones de rumbo).
- `PLAN-MVP1.md` — plan original del MVP1 (histórico; el modelo de datos canónico sigue vigente).
- `decisiones/` — Architecture Decision Records (ADRs). Una decisión, un archivo, numerado.
  - `0001-repo-mono.md` — por qué Vaulto es un solo repositorio.
- `marca/` — [manual de marca y diseño](marca/README.md): logo, color, tipografía, motion, hápticos, accesibilidad y widgets.
- `INCIDENTE-DISCO-WAL-2026-12-06.md` — [disco de Supabase lleno de WAL](INCIDENTE-DISCO-WAL-2026-12-06.md): causa, opciones de recuperación y prevención con PowerSync.

Ver también `../ARQUITECTURA.md` (contrato técnico del esquema y la sincronización).
