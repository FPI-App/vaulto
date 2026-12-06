---
estado: activo
owner: edav
creado: 2026-12-05
---

# Vaulto — roadmap por fases

> Roadmap operativo del repo. Cada fase es un milestone en GitHub y un valor del campo `Fase` en el Project «Vaulto — MVP1». La documentación de producto (brief, brandbook) sigue en el repo [`docs`](https://github.com/FPI-App/docs).

## Decisiones de rumbo (2026-12-04)

- **Objetivo:** pasar de proyecto de clase a una app de uso diario.
- **Equipo:** edav con agentes; propiedad única del repo. lmilo (Camilo) es usuario con su propio espacio.
- **Distribución:** APK propio. Google Play e iOS fuera de alcance por ahora.
- **Uso:** espacios separados por persona; el modo compartido sigue en roadmap.
- **Diseño (2026-12-06):** evolucionar la marca (nombre, esencia y color financiero se conservan) con lenguaje visual propio multiplataforma que respeta Android 17: borde a borde, gesto atrás con vista previa y hápticos. Color de marca fijo con Material You opcional; motion expresivo con propósito (<400 ms, apagable); accesibilidad mínima obligatoria. Manual en `docs/marca/` con página visual.
- **Captura automática:** lector de notificaciones de Android (sin `READ_SMS`) para SMS de Bancolombia, Google Wallet y Nequi. Revierte la exclusión «Importación de SMS → roadmap» de `PLAN-MVP1.md`. Detalle en el ADR de la Fase 1.

## Fases

| Fase | Milestone | Objetivo | Issues |
|---|---|---|---|
| 0 | Fase 0 — Cierre MVP1 | Quitar lo que bloquea el uso real: ANR del APK, cierre de validaciones, totales, gobernanza, APK personal | #38–#42 y las abiertas del MVP1 (#2, #6, #16, #17, #18, #21, #24, #25) |
| D | Fase D — Diseño y marca | Auditoría, identidad, manual de marca, tokens v2, motion, hápticos, plataforma Android, componentes v2, prototipo y rediseño de todas las pantallas. Puertas: elegir identidad (#58) y aprobar el prototipo (#65) | #57–#70 |
| 1 | Fase 1 — Base de captura | Modelo `medio_pago` y `captura`, parsers puros y motor de fusión de duplicados | #43–#47 |
| 2 | Fase 2 — Captura automática | Módulo nativo de notificaciones, ingesta automática con Deshacer/Editar e historial | Épica #48 (incluye widgets y atajos diseñados en #59) |
| 3 | Fase 3 — Presupuestos | Topes mensuales por categoría con alertas | Épica #49 |
| 4 | Fase 4 — Recurrentes y recordatorios | Movimientos fijos y recordatorios de vencimiento | Épica #50 |
| 5 | Fase 5 — Reportes | Gasto por categoría y mes, tendencias, comercios | Épica #51 |

Orden de ejecución: F0 → D → F1 → F2 → F3 → F4 → F5.

Casos borde de sync y cifrado que no bloquean el uso: #52 (hardening, sin fase).

## Reglas de la captura automática

- Registro automático con notificación **Deshacer / Editar**.
- Duplicados: mismo monto, medio de pago compatible y ventana de ~10 min se fusionan en un movimiento. El dato del banco es autoritativo; Google Wallet aporta el comercio.
- Las tarjetas se modelan como *medios de pago* ligados a una cuenta.
- El texto crudo de la notificación se guarda solo en la base local cifrada (~90 días). Al servidor sube únicamente el resultado parseado y una huella.
