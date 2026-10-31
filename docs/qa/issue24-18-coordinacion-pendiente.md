# Coordinación pendiente de #24 y #18 — resumen para revisión

Fecha de redacción: 2026-10-31. Preparado por DEV (Claude, rama `feature/dev-features`) solo con inspección local y lecturas de GitHub (`gh issue view`, `gh pr list/checks`). No se contactó a nadie, no se publicó nada, no se tocó el backend remoto ni código de producción. Convención: **Confirmado** (hay archivo o consulta que lo respalda), **Supuesto**, **Desconocido**, **Propuesto**.

> **Aviso de discrepancia.** El encargo dice que no hubo despliegue remoto. Los archivos versionados indican lo contrario: `docs/VALIDACION-PRIORIDADES-2026-10-29.md` (sección «Despliegue y suites completas») y `docs/validaciones/2026-10-29/despliegue-remoto.json` registran que el SQL con SHA-256 `8aa2f82a…115a` (0006–0016) se aplicó en el proyecto `pqxvttkyevbkfdhmcmxu` con código 0, con autorización explícita del usuario para ese comando y destino. Los criterios del cuerpo del Issue #24 en GitHub siguen sin marcar y su texto dice «no hay evidencia de despliegue remoto de 0012». DEV no pudo verificar quién ejecutó ese despliegue ni la autorización original; hay que confirmarlo antes de dar por válida cualquiera de las dos versiones. Este informe **no** autoriza ni propone un nuevo despliegue.

## 1. Issue #24 — Revisar y desplegar el protocolo de sincronización atómica v1

### 1.1 Compuertas de liberación restantes (criterios del Issue, uno por uno)

| # | Criterio del Issue | Estado | Evidencia o hueco |
|---|---|---|---|
| 1 | PR pequeño contra `feat/edav-sync-cifrado`, coordinado con lmilo | **Superado por el flujo, coordinación abierta.** El contenido llegó a `main` con el PR #29 (fusionado 2026-10-29T23:08:38Z; `089c07e` es ancestro de `HEAD`). No hay evidencia en el repositorio de una revisión de lmilo. | `gh pr list`; **Desconocido:** si lmilo revisó. Requiere coordinación externa. |
| 2 | CI del SHA `d450671` o su sucesor | **Confirmado parcialmente.** El check «Lint, typecheck y pruebas» del PR #29 figura en `pass`. | `gh pr checks 29`. No se ejecutó nada nuevo. Falta CI sobre el SHA final de `main` si cambió después. |
| 3 | Inspección de solo lectura del destino remoto | **Confirmado.** Migraciones 0001–0016, RPC `aplicar_lote_sync` y `cancelar_lote_abono` ejecutables por `authenticated` y no por `anon`, 8 tablas con guard, 0 tablas de dominio sin RLS, 0 concesiones físicas de borrado, esquema `private` no expuesto (HTTP 406 / `PGRST106`), configuración de PowerSync Cloud igual a `powersync/sync-config.yaml` (SHA-256 `4bd50a03…f8b4` en ambos lados), sin errores de replicación y con 8 tablas `public` replicadas. | `docs/validaciones/2026-10-29/despliegue-remoto.json`, `postgrest-private.json`; en el worktree `ORQUESTADOR-Codex-Main` (no está en esta rama): `docs/validaciones/2026-10-30/issue24-backend-readonly-1793421007115.json`, `issue24-private-exposure.json`, `issue24-powersync-config.json`, `issue24-powersync-status.json`. |
| 4 | Preparar y autorizar el despliegue coordinado de backend y clientes | **Preparado; autorización de clientes pendiente.** El SQL y el procedimiento existen (`docs/DESPLIEGUE-PRIORIDADES-MVP1.md`, `docs/validaciones/2026-10-29/despliegue-manifiesto.json`). **Desconocido:** qué clientes (APK, development builds, usuarios con builds anteriores a 0012) siguen en circulación. | Falta la decisión explícita de corte de clientes antiguos y de la distribución del build compatible. Requiere autorización del usuario y coordinación externa. |
| 5 | Verificar RPC por PostgREST, RLS, replicación PowerSync e idempotencia | **Mayormente confirmado, con huecos.** Ver 1.4. | Huecos: el SDK nativo no se ejercitó en la prueba de pérdida de respuesta HTTP; la publicación `powersync` sigue en `FOR ALL TABLES`. |
| 6 | Concurrencia 60+60 y 40+60 sobre principal 100, sin duplicados al reintentar | **Confirmado en dos niveles, falta coordinación con otro revisor.** Ver 1.3. | `docs/validaciones/2026-10-29/carreras-sql-qa.json` y `e2e-android-autenticado.json`. |

### 1.2 Riesgo de compatibilidad cliente/servidor de 0012

- **Confirmado (diseño):** `public.exigir_lote_sync` (`supabase/migrations/0012_aplica_lotes_sync_atomicos.sql`, línea 160 y siguientes) lanza `23514` ante cualquier INSERT/UPDATE directo de `authenticated` si `vaulto.sync_protocol` no vale `1`. Solo `aplicar_lote_sync` activa esa marca (líneas 106–107). Los grants de INSERT/UPDATE se conservan; lo que protege es el trigger.
- **Confirmado (remoto):** una escritura directa sintética de cliente antiguo recibió HTTP 400 con código `23514` y no persistió filas (`issue24-old-client-verified.json`, 2026-10-31, worktree del orquestador). Esto corrige el supuesto de `VALIDACION-PRIORIDADES-2026-10-29.md` («falta comprobarlo»). Una sonda anterior esperaba `42501` por error; el propio archivo documenta la corrección. El archivo `issue24-25-http-response-loss.json` conserva `"rejected": false` y `"ok": false` en ese caso por el oráculo equivocado; no debe citarse como éxito global.
- **Riesgo (Confirmado):** un cliente anterior a 0012 deja de poder escribir de inmediato. Su cola local queda pendiente y las lecturas siguen funcionando. Un cliente nuevo contra un servidor sin la RPC muestra «el servicio necesita actualización» y conserva la cola (`docs/PROTOCOLO-SYNC-ATOMICO.md`, «Compatibilidad y despliegue pendiente»). Como el remoto ya tiene 0012, el riesgo se concentra en dispositivos con builds antiguos.
- **Desconocido:** cuántos dispositivos con build antiguo hay y si las colas pendientes de ellos se pueden reenviar con un build nuevo (la identidad `clientId:primer:último` y la migración de #21 deben conservarse). No hay evidencia de esa verificación para un cliente real antiguo.
- **Propuesto (no ejecutado):** no revertir 0012; distribuir un build compatible y comunicar el corte. Cualquier corrección va como migración nueva revisada (`docs/DESPLIEGUE-PRIORIDADES-MVP1.md`, «Recuperación ante fallos»).

### 1.3 Validación coordinada requerida: 60+60, 40+60 e idempotencia

- **Ya existe (SQL local, dos conexiones):** `docs/validaciones/2026-10-29/carreras-sql-qa.json` — 60+60 sobre deuda 100 aplica un lote y rechaza el otro sin residuos; 40+60 deja saldo correcto; reintentos idempotentes. No valida PowerSync ni dispositivos.
- **Ya existe (dos dispositivos Android, backend remoto):** `docs/validaciones/2026-10-29/e2e-android-autenticado.json` — 60+60 offline: uno aplica y el otro recibe `23514`; se anula desde «Revisar abono pendiente»; una operación posterior sincroniza; 40+60 deja la deuda saldada; el reinicio sin conexión conserva la cola; los conteos del servidor no muestran duplicados. Desconocido registrado allí: el reintento no ocurrió tras reconectar hasta reiniciar la app.
- **Ya existe (pérdida de respuesta HTTP, API pública sintética):** `issue24-25-http-response-loss.json` y `issue24-response-loss-ledger.json` (worktree del orquestador) — la aplicación y la cancelación confirmadas en el servidor devuelven `already_applied` y `cancelled` al reintentar, con un solo recibo por lote. `nativeSdkExercised: false`.
- **Falta coordinar:**
  1. Repetir 60+60 y 40+60 con datos sintéticos nuevos sobre principal 100 en el build vigente, con la misma matriz y conteos sin duplicados, ejecutada por un revisor distinto de quien implementó (QA/lmilo). No se repitió en esta sesión.
  2. Idempotencia con el SDK nativo (pérdida de respuesta real en el conector), actualmente no ejercida. Depende de que el APK arranque; ver `docs/qa/continuacion-25-24-21-18.md` (timeout/ANR de arranque, causa no probada).
  3. Segundo dispositivo físico: no hay uno confirmado (solo `emulator-5554`).

### 1.4 Evidencia que ya existe (resumen con rutas)

| Hecho | Ruta |
|---|---|
| 60 aserciones pgTAP históricas; suites completas con 75 aserciones tras 0014–0016 en `vaulto_qa` | `docs/PROTOCOLO-SYNC-ATOMICO.md`; `docs/validaciones/2026-10-29/sql-qa-completa.json` |
| Despliegue remoto 0006–0016, RPC, grants y RLS | `docs/validaciones/2026-10-29/despliegue-remoto.json` |
| `private` no expuesto por PostgREST | `docs/validaciones/2026-10-29/postgrest-private.json` |
| Pruebas del conector (recibos, pérdida de confirmación, errores sanitizados) | `app/src/lib/sync/SupabaseConnector.test.ts`; `docs/PROTOCOLO-SYNC-ATOMICO.md` |
| Cliente antiguo rechazado, PowerSync Cloud igual al canónico, solo lectura | `docs/validaciones/2026-10-30/` (worktree `ORQUESTADOR-Codex-Main`, no incluido en esta rama) |

Esas verificaciones no se repitieron aquí. DEV no ejecutó pruebas, SQL ni consultas remotas.

### 1.5 Hallazgos abiertos relacionados

- **Propuesto:** la publicación `powersync` (0003) está `FOR ALL TABLES`; `replication_schemas` remoto incluye `auth`, `private`, `public`, `realtime`, `storage`, `supabase_migrations` y `vault` (`issue24-backend-readonly-1793421007115.json`). El servicio solo entrega las 8 tablas `public` por reglas, pero restringir la publicación exige migración revisada y autorización aparte.
- **Desconocido:** retraso del reintento tras reconectar y parada del stream tras Fast Refresh (`e2e-android-autenticado.json`).
- **Confirmado:** no hay retención ni purga de los recibos de `private.vaulto_sync_lote` (`docs/PROTOCOLO-SYNC-ATOMICO.md`).

### 1.6 Autorizaciones y coordinación que siguen necesarias

- Confirmar con el usuario si el despliegue del 2026-10-29 fue el aprobado y cerrar la discrepancia con el cuerpo del Issue.
- Autorización explícita del usuario para: repetir pruebas con escrituras sintéticas en el remoto, corte de clientes antiguos y cualquier migración nueva (incluida la restricción de la publicación).
- Coordinación externa con lmilo (el protocolo afecta la subida de las ocho tablas, incluidas las de Track A). Nadie lo ha contactado desde esta rama.
- El cierre del Issue no corresponde a DEV; solo procede con evidencia de cada criterio.

## 2. Issue #18 — Alinear docs del spine al modelo canónico

### 2.1 Documentación frente a despliegue

- **Documentación (alcance de #18):** `ARQUITECTURA.md` §1, `supabase/policies/README.md`, README de la app, runbooks y plan. El Issue lo dice expresamente: «Documentar no prueba despliegue».
- **Despliegue (alcance de #6/#24):** aplicación remota de migraciones, PowerSync y sincronización entre dispositivos. Ningún criterio de #18 depende de ejecutarlos.
- **Estado de integración:** el PR #22 (documentación de cifrado) figura `MERGED` y el #29 también, así que el primer criterio («Revisar e integrar documentación de PR #22 y rama atómica #23, #24») está integrado en `main`. Falta la revisión documentada de que los textos coinciden con el código.

### 2.2 Confirmaciones de revisión que quedan

| Criterio de #18 | Estado | Referencia |
|---|---|---|
| Revisar e integrar la documentación de PR #22 y de la rama atómica | Integrado (PR #22 y #29 fusionados). Revisión DEV hecha sobre el diff local del coordinador. | `docs/qa/issue18-actualizacion.md`. Los documentos históricos (`INICIO-TRACK-B`, `ENTREGA-PENDIENTES-EDAV`, `AVANCE-TRACK-B`, `DIAGNOSTICO-*`, `VALIDACION-SYNC-CIFRADO`) **no se revisaron** y pueden contradecir el estado actual. |
| Reconciliar checklists, rutas antiguas y runbooks con lo implementado | **Abierto.** Residuos que DEV señaló: `SQLCIPHER_DEV_KEY` en `.env.example`; `ANON_KEY` en `app/README.md`, `docs/INFRA-SETUP.md:102` y `docs/PLAN-MVP1.md`; mención a `README-OWNER.md` inexistente; árbol de `lib/` incompleto; `sync/` descrito con «resolución de conflictos»; `supabase/README.md` con edge functions. | Tabla de hallazgos 1–7 en `docs/qa/issue18-actualizacion.md`. **Desconocido:** cuáles quedaron corregidas después en el worktree del coordinador; DEV no volvió a compararlas. |
| Confirmar coordinación con lmilo en la revisión compartida | **Abierto.** No hay evidencia de que lmilo haya revisado `ARQUITECTURA.md` y `supabase/policies/README.md`. | Requiere contacto externo, no realizado. |
| Decisión sobre `SQLCIPHER_DEV_KEY` y `ANON_KEY` → `PUBLISHABLE_KEY` | Sin respuesta registrada. | Preguntas opcionales de `docs/qa/issue18-actualizacion.md`. |
| Sync Streams en la imagen autoalojada `journeyapps/powersync-service:1.27.0` | **Desconocido.** | `docs/qa/issue18-actualizacion.md`, «NO verificado». |

Aclaración de historial: `9f32bdb` y su reversión `24434a8` están en `feature/dev-features`. Al integrar el informe de #18 hay que tomar solo el commit que añade el informe, no esos dos (ver `docs/qa/issue18-actualizacion.md`, «Aclaración de proceso»).

## 3. Resumen revisable por el coordinador (tras aprobación del usuario)

1. **#24:** el backend remoto está, según los archivos, en 0001–0016 con RPC, RLS, grants y PowerSync alineados; el cliente antiguo es rechazado con `23514`; 60+60, 40+60 e idempotencia tienen evidencia SQL local, E2E Android en dos dispositivos y pérdida de respuesta HTTP sintética. Quedan: aclarar la discrepancia sobre el despliegue, revisión de lmilo, repetición independiente de 60+60/40+60 y de idempotencia con el SDK nativo (bloqueada por el arranque del APK), decisión sobre clientes antiguos y la propuesta de restringir la publicación `powersync`.
2. **#18:** la documentación principal está integrada; faltan reconciliar los residuos listados, revisar los documentos históricos y obtener la confirmación de lmilo. No es una prueba de despliegue.
3. **No ocurrió en esta tarea:** pruebas, escrituras remotas, comentarios, contacto con personas, push, PR ni cierre de issues. Se necesitan coordinación externa y autorización del usuario para cualquier despliegue o escritura remota.

## 4. Verificación hecha para este informe

- Lectura de `AGENTS.md`, `docs/PLAN-MVP1.md`, `docs/PROTOCOLO-SYNC-ATOMICO.md`, `docs/DESPLIEGUE-PRIORIDADES-MVP1.md`, `docs/VALIDACION-PRIORIDADES-2026-10-29.md`, `docs/qa/issue18-actualizacion.md`, `supabase/migrations/0012_*.sql` y los JSON de `docs/validaciones/2026-10-29/` y (solo lectura, otro worktree) `2026-10-30/`.
- `gh issue view 24` y `18`, `gh pr list` y `gh pr checks 29` (lecturas).
- `git merge-base --is-ancestor 089c07e HEAD` → 0 (el PR #29 está en esta rama).
- Sin pruebas ni linters: solo se añade documentación.
