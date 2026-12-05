# Vaulto

## Contexto y objetivo

App de finanzas personales offline-first para Colombia/LATAM, en uso real por su autor. El MVP1 (cuentas, categorías, movimientos, deudas, abonos y dashboard) está construido. El trabajo continúa por fases definidas en `docs/ROADMAP.md`; consulta ese documento y la issue correspondiente antes de implementar. `docs/PLAN-MVP1.md` es histórico: su modelo de datos canónico sigue vigente, pero ya no la separación por tracks.

## Stack y estructura

- `app/`: Expo, React Native, TypeScript y Expo Router.
- `packages/shared/`: tipos, dominio puro, contrato `DeudasSelectors` y esquema PowerSync.
- `supabase/`: migraciones, RLS, pruebas SQL y configuración de PowerSync.
- `docs/`: roadmap, decisiones (ADRs) y documentación técnica.
- Gestor: pnpm; respeta la versión fijada en `package.json` y `pnpm-lock.yaml`.

## Convenciones

- Español en documentación y commits; TypeScript estricto, comillas simples y sin punto y coma.
- Propiedad única: edav mantiene todo el repo con apoyo de agentes. La separación Track A/B y la revisión obligatoria de lmilo quedaron retiradas el 2026-12-04.
- Conserva la interfaz existente en `packages/shared/src/domain/selectors.ts`; el dashboard consume ese contrato.
- El modelo canónico manda sobre documentación anterior: aislamiento por espacio y membresía, montos decimales exactos y soft delete.
- El repositorio es público: fixtures, issues y documentos usan datos sintéticos o anonimizados. Nunca incluyas números de tarjeta o cuenta, mensajes bancarios reales ni secretos.
- Distribución: APK propio (EAS o build local). Google Play e iOS están fuera de alcance mientras no se decida lo contrario.
- Aplica las reglas globales del usuario sobre secretos, borrados, bases de datos y confirmación explícita para `git push`.

## Trabajo por fases

- Cada fase es un milestone (`Fase N — …`) y un valor del campo `Fase` del Project «Vaulto — MVP1». Las épicas se desglosan en issues al iniciar su fase.
- Al ejecutar una fase: una rama y un worktree por issue (`faseN/<issue>-<slug>`) basados en `origin/main`; un agente implementa, otro revisa y se verifica contra el «Hecho cuando» de la issue.
- Cada PR enlaza su issue y aporta evidencia de los comandos ejecutados.
- Siempre requieren aprobación explícita aparte: `git push`, migraciones o despliegues remotos, escrituras en bases de datos reales, borrado de archivos o datos y operaciones destructivas de Git.
- Al cerrar una fase, informa qué se verificó, qué no y qué pasa a la siguiente fase o a hardening.

## Comandos y verificación

- Instalación: `pnpm install --frozen-lockfile`.
- Calidad: `pnpm typecheck`, `pnpm lint`, `pnpm test`.
- Pruebas SQL: `pnpm db:test`, solo con un entorno local preparado.
- Desarrollo: `pnpm app:dev`; los módulos nativos de SQLite/PowerSync requieren development build.
- Consulta los scripts antes de ejecutar operaciones de infraestructura: `db:migrate` ejecuta `supabase db reset` y requiere revisión del destino y autorización antes de usarlo.
- Prueba el dominio sin red. Las pruebas de TypeScript no sustituyen las pruebas nativas, de RLS ni de sincronización entre dispositivos.
- Distingue Confirmado, Supuesto, Desconocido y Propuesto. Registra solo verificaciones ejecutadas y conserva los informes locales existentes.
