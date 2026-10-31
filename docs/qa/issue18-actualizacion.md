# Issue #18 — actualización de documentación (DEV)

Rama `feature/dev-features`. Solo documentación: no se cambió código de producción, configuración desplegada, SQL ni credenciales. Los cambios en `README.md`, `ARQUITECTURA.md`, `app/README.md`, `supabase/` y `docs/PLAN-MVP1.md` tocan documentación compartida; deben entrar por un PR pequeño con aviso a lmilo (no se envió ningún mensaje externo).

## Archivos modificados

| Archivo | Cambio |
|---|---|
| `README.md` | pnpm fijado en 9.12.0 (no `latest`) e instalación con `--frozen-lockfile`; `db:migrate` marcado destructivo (`supabase db reset`) con aviso de autorización; Expo Go no sirve (development build); stack de sync sin prometer merge por campo; estructura real de `lib/` y `domain/selectors.ts`; scripts `test`, `db:test`, `infra:check`. |
| `ARQUITECTURA.md` | Migración legacy SQLCipher implementada (original conservado) con evidencia Android y garantías nativas aún pendientes; merge por campo y LWW marcados **no implementados**; recuperación/anulación implementada (RPC `cancelar_lote_abono`, 0013+) con lo pendiente; distinción Sync Streams (nube) frente a `sync_rules.yaml` legacy; rutas reales del contrato y su adaptador SQLite/provider. |
| `app/README.md` | Variables `PUBLISHABLE_KEY` (ANON legacy aceptada), instalación frozen, `db:migrate` destructivo, estructura real de `lib/`, `domain/selectors.ts`, `SQLiteDeudasSelectors` y provider, retirada del `README-OWNER.md` inexistente, SQLCipher/migración y variante web solo de desarrollo. |
| `supabase/policies/README.md` | Nota de que la RLS de `perfil` es más amplia que el sync actual (solo propio); dos formatos de reglas de sync no equivalentes; esbozo marcado ilustrativo. |
| `supabase/README.md` | Aclara que `sync_rules.yaml` es solo para el PowerSync autoalojado. |
| `docs/DEMO-MVP1.md` | PowerSync Cloud usa `powersync/sync-config.yaml`, no `supabase/sync_rules.yaml`. |
| `docs/INFRA-SETUP.md` | `db:migrate` destructivo y variable `PUBLISHABLE_KEY`. |
| `docs/PLAN-MVP1.md` | Solo rutas: `domain/selectors.ts` en lugar de `contracts/deudas-selectors.ts`, y `lib/supabase.ts`. No se marcó ningún checklist. |
| `docs/validaciones/2026-10-30/estado-backend-y-sync-reportado.md` | Nuevo. Hechos del preflight informados por el coordinador, etiquetados como no verificados por DEV, y la propuesta de endurecer la publicación `FOR ALL TABLES` (no aplicada). |

## Comandos ejecutados y resultados (todos de solo lectura)

- Existencia de 14 rutas citadas en la documentación (`selectors.ts`, `deudasSelectors.ts`, `DeudasSelectorsProvider.tsx`, `supabase.ts`, `db.ts`, `LegacyDatabaseMigration.ts`, `SyncRecoveryStore.ts`, ambos YAML, `docker-compose.yml`, ambos `.env.example`, `lib/espacio`, `PROTOCOLO-SYNC-ATOMICO.md`): todas existen.
- `package.json` fija `"packageManager": "pnpm@9.12.0"`; `supabase/powersync/docker-compose.yml` usa `journeyapps/powersync-service:1.27.0`.
- Búsqueda de referencias obsoletas (`README-OWNER`, `contracts/deudas`, `lib/supabase/`) en los documentos editados: sin coincidencias.
- Hash SHA-256 del blob versionado de `powersync/sync-config.yaml`: prefijo `4bd50a03b6bc6edf` (LF). El árbol de trabajo en Windows es CRLF y produce otro hash; el coordinador debe comparar contra el blob o normalizar.
- No se ejecutaron `lint`, `typecheck` ni `test`: no hubo cambios de código.

## Confirmado, Supuesto, Desconocido, Propuesto

- **Confirmado (repositorio):** rutas y archivos anteriores; `perfil` en el sync es `id = auth.user_id()`; el legacy usa `bucket_definitions`.
- **Reportado por el coordinador, no verificado por DEV:** coincidencia byte a byte de la configuración remota, migraciones 0001–0016, 8 triggers de guarda, RLS en 8 tablas, RPC ejecutables por `authenticated` y no por `anon`, 0 concesiones DELETE/TRUNCATE.
- **Supuesto:** que la imagen autoalojada 1.27.0 no soporta Sync Streams `edition: 3`; por eso el legacy no se tocó.
- **Desconocido:** causa del reintento tardío tras reconectar (#25) y comportamiento remoto ante pérdida de respuesta.
- **Propuesto, no aplicado:** restringir la publicación `powersync` (`FOR ALL TABLES`, migración 0003) a las ocho tablas del dominio.

## NO verificado

- Ninguna prueba nativa, de dispositivo ni de sincronización entre dispositivos se ejecutó hoy ni se afirma. Los criterios pendientes del Issue #18 (integrar documentación de PR #22 y de la rama atómica #23/#24, reconciliar todos los runbooks antiguos y confirmar la coordinación con lmilo) **siguen pendientes**: este cambio no los completa.
- Los documentos históricos (`INICIO-TRACK-B`, `ENTREGA-PENDIENTES-EDAV`, `AVANCE-TRACK-B`, `DIAGNOSTICO-*`, `VALIDACION-SYNC-CIFRADO-2026-10-27`) conservan su contenido original; en particular este último aún dice que la migración antigua está pendiente.
- Los checklists de `docs/PLAN-MVP1.md` e `docs/INFRA-SETUP.md` siguen sin marcar; no se reconciliaron uno a uno.
- No se verificó el soporte de Sync Streams en la versión autoalojada.

## Preguntas opcionales para el cierre

- ¿Se quiere marcar `VALIDACION-SYNC-CIFRADO-2026-10-27.md` como histórico con un encabezado?
- ¿Se reconcilian ahora los checklists del plan o se dejan para un PR aparte?
