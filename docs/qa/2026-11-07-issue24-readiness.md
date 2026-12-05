# Informe de Aceptación No Nativa de Issue #24 y Preparación de Issue #6 (Corregido)

- **Fecha:** 2026-11-07  
- **Worktree QA:** `C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests`  
- **Rama Local QA:** `feature/qa-tests` (HEAD local previo: `8d095bd`, base inicial `8bc99b3`)  
- **Checkout Orquestador:** `C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main` (Rama `orchestration/issue-26`, HEAD `c49c0ed...`, base inicial `532bca5`)  
- **Directiva del Usuario:** Continuar con los demás issues y posponer la validación nativa de Android para una fase posterior. Entorno estrictamente sin producción, sin mutaciones y sin exposición de credenciales.  
- **Destino del Informe:** [`docs/qa/2026-11-07-issue24-readiness.md`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/docs/qa/2026-11-07-issue24-readiness.md)

---

## 1. Resumen Ejecutivo y Metodología de Validación

El presente informe consolida la **aceptación no nativa del Issue #24** (*Revisar y desplegar el protocolo de sincronización atómica v1*) y concreta la **preparación técnica pendiente del Issue #6** (*Llenar .env, compartir keys y verificar sync 2 dispositivos*), incorporando las correcciones de rigor epistémico solicitadas por la coordinación.

### Reglas de Seguridad y Límites Metodológicos
1. **Invarianza de Entorno:** Ninguna operación destructiva, mutante o DDL/DML administrativo fue ejecutada contra el backend remoto ni contra bases locales. Se conservan intactos todos los reportes, fixtures e historiales existentes.
2. **Protección Cero de Credenciales:** No se imprimieron tokens, cookies, contraseñas ni URLs con credenciales embebidas.
3. **Delimitación de Fuentes y Consultas:**
   - La consulta remota en esta sesión se limitó estrictamente a metadatos de PowerSync Cloud mediante `powersync fetch status/config`.
   - **Aclaración crítica:** Las consultas de PowerSync Cloud verifican la conectividad del servicio PowerSync con PostgreSQL y las reglas desplegadas en la nube, pero **NO revalidan migraciones, permisos (grants), RLS, trigger guards (`23514`) ni exclusión del esquema `private` en Supabase/PostgREST**. Dicha evidencia permanece como histórica (2026-10-29/30) y no fue reconsultada directamente hoy.
4. **Distinción Epistémica Estricta:** Se desglosa según las categorías canónicas del proyecto: **Confirmado**, **Supuesto**, **Desconocido** y **Propuesto**.

---

## 2. Matriz de Aceptación Exhaustiva: Issue #24

A continuación se contrasta cada criterio formal del Issue #24 separando con precisión la evidencia histórica, la inspección estática de código de esta sesión y los metadatos de configuración remota:

| # | Criterio de Aceptación | Evidencia Histórica (2026-10-29 / 2026-10-31) | Evidencia Actual de Esta Sesión (2026-11-07) | Brecha Pendiente y Tipo de Bloqueo | Estado Categorizado |
|---|---|---|---|---|---|
| **1** | **Abrir y revisar PR pequeño contra feat/edav-sync-cifrado; coordinar con lmilo porque afecta la subida de las 8 tablas** | • Rama `feat/edav-sync-atomico` (`d450671`) integrada en `integracion/mvp1-prioridades` y fusionada en `main` mediante PR [#29](https://github.com/FPI-App/vaulto/pull/29).<br>• Fixtures y extensiones QA abiertas en PR [#37](https://github.com/FPI-App/vaulto/pull/37). | • Inspección estática del contrato de subida en [`SupabaseConnector.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/src/lib/sync/SupabaseConnector.ts#L48-L72): maneja atómicamente las 8 tablas de dominio (`espacio`, `espacio_miembro`, `perfil`, `cuenta`, `categoria`, `movimiento`, `deuda`, `pago`).<br>• 22 pruebas unitarias en [`SupabaseConnector.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/src/lib/sync/SupabaseConnector.test.ts) pasan al 100% sobre código cliente. | • **Revisión Externa:** Coordinación y aprobación técnica formal con `lmilo` sobre el contrato de subida y PR #37. Por directiva de AGENTS.md, QA no contacta a colaboradores externos directamente. | **Confirmado en código e integrado en main (PR #29); Pendiente de revisión formal externa con lmilo** |
| **2** | **Verificar CI del SHA exacto o su sucesor revisado** | • GitHub Actions aprobó SHA base y sucesores (ej. run 41253551479 en PR #37 sobre `55c65d6` en 43 s; run 41192959696 sobre `b721bab` en 41 s). | • En worktree QA (`feature/qa-tests`, HEAD local `8bc99b3`): `pnpm test` (197 pruebas locales: 79 shared + 118 app), `node --test scripts/*.test.mjs` (12 pruebas), `typecheck` y `lint` aprueban al 100%.<br>• *Aclaración de rigor:* Las pruebas locales no equivalen a CI remoto; el CI de commits locales no existe hasta su publicación (`git push`). | • **CI Remoto:** Ejecución formal de CI en GitHub Actions para cualquier nuevo SHA que se publique a origin. | **Confirmado históricamente en SHAs remotos anteriores; Pruebas locales pasando en HEAD actual; CI remoto de HEAD actual inexistente hasta publicación** |
| **3** | **Inspeccionar en solo lectura el destino remoto, migraciones aplicadas, grants y esquema private no expuesto** | • `docs/validaciones/2026-10-29/despliegue-remoto.json`: Proyecto `pqxvttkyevbkfdhmcmxu` con migraciones 0001–0016 aplicadas.<br>• 8 tablas del dominio con RLS habilitado (`ENABLE ROW LEVEL SECURITY`); 0 concesiones DELETE/TRUNCATE para roles clientes.<br>• `postgrest-private.json`: `Accept-Profile: private` devolvió HTTP 406 (`PGRST106`). | • **Metadata Cloud PowerSync:** `powersync fetch instances` confirma instancia `Development` (`6a40d30835ca576ca0e055fd`) vinculada; `powersync fetch status` reporta conexión PostgreSQL activa (`connected: true`, `errors: []`), réplica inicial completa, `service.version: 1.28.1`.<br>• **Inspección Estática de SQL:** Migraciones [`0012`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/migrations/0012_aplica_lotes_sync_atomicos.sql) y [`0013`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/migrations/0013_refuerza_lotes_y_registra_cancelaciones.sql) crean `private.vaulto_sync_lote` con `FORCE ROW LEVEL SECURITY`, política estricta por `user_id` y permisos limitados a `authenticated`.<br>• *Aclaración:* La consulta a PowerSync Cloud no revalida RLS, grants ni PostgREST hoy; esa evidencia es histórica. | • Ninguna en la revisión documental y metadatos de configuración Cloud disponibles. | **Confirmado históricamente en backend remoto; Confirmado estáticamente en código SQL; Metadatos Cloud de replicación activos** |
| **4** | **Preparar y autorizar despliegue coordinado: clientes nuevos requieren RPC y clientes antiguos no escriben directamente tras 0012** | • Manifiesto transaccional preparado en `scripts/prepare-mvp1-deployment.mjs` con lock asesor y chequeo estricto del historial 0001–0005.<br>• Aplicado exitosamente el 2026-10-29 con código de salida 0.<br>• Verificado en `issue24-old-client-verified.json`: escritura directa `POST /rest/v1/categoria` rechazada con HTTP 400 y SQLSTATE `23514` por statement trigger `exigir_lote_sync`, 0 filas insertadas. | • Verificación unitaria de [`prepare-mvp1-deployment.test.mjs`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/scripts/prepare-mvp1-deployment.test.mjs): aprueba en 8 ms.<br>• Inspección estática del trigger en [`0012_aplica_lotes_sync_atomicos.sql:160-178`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/migrations/0012_aplica_lotes_sync_atomicos.sql#L160-L178): las 8 tablas de dominio definen trigger `BEFORE INSERT OR UPDATE` que exige `current_setting('vaulto.sync_protocol', true) = '1'`.<br>• Cliente en [`SupabaseConnector.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/src/lib/sync/SupabaseConnector.ts#L69-L72) usa exclusivamente las RPCs. | • *Decisión opcional de hardening:* Restricción de publicación PostgreSQL permanece como propuesta opcional pendiente de evaluación (no requerida para el criterio). | **Confirmado históricamente en base remota; Confirmado estáticamente en triggers y cliente** |
| **5** | **Aplicar únicamente cambios aprobados y verificar RPC mediante PostgREST, RLS, replicación PowerSync e idempotencia** | • Replay idempotente validado en `issue24-25-http-response-loss.json`: reintento tras socket destruido devolvió `already_applied` con 1 sola fila persistida.<br>• `e2e-android-autenticado.json`: replicación PowerSync convergente en 2 dispositivos. | • `powersync fetch config`: Las reglas desplegadas en la nube tienen equivalencia semántica normalizada (LF trim) con [`powersync/sync-config.yaml`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/powersync/sync-config.yaml) (Sync Streams v3).<br>• 4 pruebas unitarias en [`SyncRecoveryStore.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/src/lib/sync/SyncRecoveryStore.test.ts) y 22 en [`SupabaseConnector.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/src/lib/sync/SupabaseConnector.test.ts) validan el protocolo 1 y el manejo estricto de recibos en cliente. | • **Prueba Nativa:** Comprobación de pérdida abrupta de socket físico en hardware real (no proxy HTTP sintético ni doble de prueba), pospuesta con la fase Android. | **Confirmado históricamente en backend remoto; Confirmado en metadatos Cloud y unitarios cliente; Pendiente de prueba de pérdida de respuesta física en hardware** |
| **6** | **Validar concurrencia 60+60 y 40+60 sobre principal 100 con datos sintéticos; sin duplicados al reintentar** | • Capa PostgreSQL: `carreras-sql-qa.json` (`test-sync-concurrency.mjs` con dos conexiones simultáneas) confirmó que 60+60 aplica 1 lote y rechaza el sobrepago con `23514`; 40+60 salda la deuda en 0; ambos reintentos son idempotentes.<br>• Capa Móvil / PowerSync: `e2e-android-autenticado.json`: probado en vivo en 2 emuladores (`emulator-5554` y `emulator-5556`) con usuarios sintéticos A y B en el mismo espacio. 60+60 offline aplicó en D1 y rechazó en D2 con 23514; anulación en UI y abono de 40 saldó deuda (servidor con 11 lotes applied + 1 cancelled). | • Inspección de locks en [`0013_refuerza_lotes_y_registra_cancelaciones.sql:90-92`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/migrations/0013_refuerza_lotes_y_registra_cancelaciones.sql#L90-L92): `perform pg_advisory_xact_lock(hashtextextended('vaulto-sync:' || v_space::text, 0));` serializa por espacio, garantizando atomicidad.<br>• [`recuperacionAbonosRechazados.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/src/lib/sync/recuperacionAbonosRechazados.test.ts) (9 pruebas) valida la lógica cliente ante 23514. | • **Prueba Nativa:** Repetición de la prueba concurrente de dos dispositivos sobre el build móvil actual (pospuesta para fase Android). | **Confirmado históricamente en SQL y 2 dispositivos móviles; Confirmado estáticamente en código de locks y lógica cliente** |

---

## 3. Preparación Concreta de Issue #6 (Sin Android)

El Issue #6 (*Llenar .env, compartir keys y verificar sync 2 dispositivos*) presenta el siguiente balance técnico y de gobernanza:

### 3.1 Estado de Variables de Entorno y Conectividad
- **Variables de Entorno Locales:**
  [`scripts/check-infra.mjs`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/scripts/check-infra.mjs) valida de forma segura si `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_POWERSYNC_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o `ANON_KEY`) están configuradas. En este checkout de QA, dichas variables locales no están presentes en archivos `.env` (diseño seguro para prevenir fugas accidentales al repositorio).
- **Entornos EAS:**
  Históricamente se reportó la vinculación con EAS (`edav404s-team` en PR #22 y commit `a804757`). En esta sesión, la CLI de EAS no estuvo disponible en el entorno de testing, por lo que el estado actual exacto de los secretos remotos de EAS permanece como **Histórico / No verificado directamente en esta sesión (Desconocido)**.
- **Pruebas de Diagnóstico:**
  La suite [`scripts/check-infra.test.mjs`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/scripts/check-infra.test.mjs) (8 pruebas) pasa al 100%, verificando que el diagnóstico no imprima claves ni tolere URLs inválidas o con tokens embebidos.

### 3.2 Purga Local al Revocar Membresía (Pendiente Técnico Identificado)
- **Comportamiento en UI (Histórico):**
  En `e2e-android-autenticado.json` (2026-10-30), se asignó una membresía sintética al usuario B en el espacio del usuario A y posteriormente se revocó (`UPDATE public.espacio_miembro SET deleted_at = now()`). En la interfaz móvil, B volvió a su espacio vacío inmediatamente sin reiniciar la app.
- **Mecanismo PowerSync Sync Streams:**
  En [`powersync/sync-config.yaml`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/powersync/sync-config.yaml), la macro `user_spaces` exige `deleted_at IS NULL`. Al marcarse `deleted_at`, las filas de ese espacio dejan de coincidir con la query y el protocolo instruye al cliente a emitir un `DELETE` local.
- **Brecha / Pendiente Exacto:**
  No se puede asumir la purga a nivel de motor basándose únicamente en lo observado en la interfaz de usuario. Falta realizar una auditoría forense directa sobre el archivo SQLite local del dispositivo (`vaulto.<userIdB>.sqlite`) para verificar si las tablas `cuenta`, `movimiento`, `categoria`, `deuda` y `pago` eliminan físicamente (o marcan borrados) los registros del espacio revocado.
- **Clasificación:** **Desconocido Pendiente (requiere prueba nativa y auditoría forense de SQLite en dispositivo)**.

### 3.3 Entrega Segura y Checkpoint a lmilo (Pendiente de Gobernanza)
- **Criterio de Issue #6:**
  > *«Completar .env (URL, ANON_KEY, POWERSYNC_URL), compartir keys con lmilo por canal seguro (NO al repo). Avisar a lmilo: spine LIVE. Confirmar entrega segura de configuración a lmilo y checkpoint B.0, sin publicar secretos.»*
- **Estado Actual y Salvaguarda de Seguridad:**
  - Conforme a la directiva de AGENTS.md y al encargo de QA, **QA no contacta a colaboradores externos ni comparte secretos**.
  - Este punto se declara formalmente como **Pendiente de Coordinación Externa / Decisión del Coordinador**: El coordinador (o el usuario) deberá suministrar a `lmilo` por un canal seguro fuera de banda (e.g. gestor de contraseñas de equipo o variable cifrada de CI) las variables del backend para permitirle configurar su entorno local y formalizar el Checkpoint B.0.

---

## 4. Decisión Pendiente Separada: Propuesta de Restricción de Publicación PowerSync

En la migración inicial [`supabase/migrations/0003_powersync_setup.sql`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/migrations/0003_powersync_setup.sql), la publicación de PostgreSQL se definió como:
```sql
CREATE PUBLICATION powersync FOR ALL TABLES;
```
Esto genera que el replication slot envíe los cambios del WAL de todas las tablas de la base de datos hacia el servicio PowerSync.

### Evaluación Técnica y Clarificación de Estado
1. **Propuesta Opcional de Hardening (No Autorizada):**
   Se propuso anteriormente evaluar acotar la publicación exclusivamente a las 8 tablas de dominio:
   ```sql
   ALTER PUBLICATION powersync SET TABLE public.espacio, public.espacio_miembro, public.perfil,
     public.cuenta, public.categoria, public.movimiento, public.deuda, public.pago;
   ```
2. **Impacto en los Criterios de Aceptación:**
   Esta propuesta es una **mejora opcional no autorizada** y **NO es necesaria ni requerida para declarar cumplidos los criterios históricos de cierre**:
   - `powersync/sync-config.yaml` en PowerSync Cloud solo consulta y entrega tablas de `public` delimitadas por `user_spaces` y `auth.user_id()`. PowerSync no entrega datos de `private`, `vault` ni `auth` a ningún cliente móvil.
   - PostgREST bloquea cualquier consulta al esquema `private` con HTTP 406 (`PGRST106`).
   - La tabla `private.vaulto_sync_lote` tiene `FORCE ROW LEVEL SECURITY` con política estricta por `user_id = auth.uid()`.
   - *Nota de rigor:* Las 8 tablas del dominio en `public` tienen RLS estándar (`ENABLE ROW LEVEL SECURITY`), sin `FORCE`.
3. **Resolución:**
   Permanece catalogada como **Propuesto (Decisión Administrativa Opcional)**, separada de la matriz de aceptación funcional.

---

## 5. Análisis de Archivos de Sincronización y Configuración

### 5.1 Destinos Diferenciados: `powersync/sync-config.yaml` vs `supabase/sync_rules.yaml`
- **Contexto de Arquitectura ([`supabase/README.md:53-63`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/README.md#L53-L63)):**
  El archivo [`supabase/sync_rules.yaml`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/sync_rules.yaml) está concebido para montarse directamente en el contenedor Docker de PowerSync self-hosted local (`supabase/powersync/docker-compose.yml`), el cual opera bajo la sintaxis clásica de buckets v2 (`bucket_definitions`).
- **Configuración de PowerSync Cloud:**
  Por su parte, [`powersync/sync-config.yaml`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/powersync/sync-config.yaml) está diseñado para la instancia Cloud, utilizando la sintaxis moderna **Sync Streams (Edition 3)**.
- **Dictamen:**
  Ambos archivos atienden a **dos destinos de ejecución distintos e independientes** (Docker self-hosted local vs PowerSync Cloud). No constituyen un defecto ni deben unificarse mediante symlinks o sustituciones precipitadas sin antes verificar la compatibilidad del servicio Docker self-hosted.

### 5.2 Comparación y Verificación de Integridad de Reglas Cloud
Al consultar la instancia Cloud `Development` (`6a40d30835ca576ca0e055fd`) mediante `powersync fetch config`:
- El archivo local [`powersync/sync-config.yaml`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/powersync/sync-config.yaml) en disco Windows (con saltos de línea CRLF) presenta el hash SHA-256 raw:
  `451919061A5B31DE3E3A7430E7AEB930CB29183403B802173F3952AB723DE077`
- Al normalizar saltos de línea (LF) y espacios de borde en ambos textos, el hash resultante es:
  `293764b05f210c6bf3064bb911afcb596ad517e44ca58e4339b12100a355470c`
- **Resultado:** Se confirma la **equivalencia de contenido semántico normalizado** entre el archivo local de Cloud (`powersync/sync-config.yaml`) y las reglas activas desplegadas en PowerSync Cloud.

---

## 6. Comandos Propios Ejecutados y Evidencia Sanitizada

A continuación se registran los comandos ejecutados por QA en esta sesión:

### 6.1 Pruebas de Unidad y Dominio del Workspace
```text
Comando: pnpm test
Resultado: Exit code 0
Detalle:
  - packages/shared: 6 suites, 79 tests pasados (1.23 s)
  - @vaulto/app: 17 suites, 118 tests pasados (3.10 s)
  - Total: 197 tests pasados, 0 fallados
```

### 6.2 Pruebas de Validación de Infraestructura y Scripts
```text
Comando: node --test scripts/*.test.mjs
Resultado: Exit code 0
Detalle:
  - scripts/check-infra.test.mjs: 8 tests pasados (48.8 ms)
  - scripts/prepare-mvp1-deployment.test.mjs: 1 test pasado (8.0 ms)
  - scripts/test-rls-local.test.mjs: 3 tests pasados (5.6 ms)
  - Total: 12 tests pasados, 0 fallados (duración total 273 ms)
```

### 6.3 Verificación de Tipos TypeScript y Linter
```text
Comando: pnpm typecheck
Resultado: Exit code 0 (limpio en shared y app)

Comando: pnpm lint
Resultado: Exit code 0 (limpio en shared y app)
```

### 6.4 Diagnóstico de Entorno Local (Modo Seguro)
```text
Comando: node scripts/check-infra.mjs
Resultado: Exit code 1 (Esperado en entorno de testing seguro sin archivos .env locales comiteados)
Salida sanitizada:
  EXPO_PUBLIC_SUPABASE_URL: falta configurar
  EXPO_PUBLIC_POWERSYNC_URL: falta configurar
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY (o EXPO_PUBLIC_SUPABASE_ANON_KEY): falta configurar
  Este chequeo no aplica migraciones ni verifica sesiones, RLS o sync entre dispositivos.
```

### 6.5 Inspección de Metadatos de PowerSync Cloud CLI
```text
Comando: powersync fetch instances
Resultado: Exit code 0
Salida:
  Organization: edav404 id: 6a40d2d4e46c20000777ccca
    Project: FPI-App id: 6a40d307b0f9f400070b69cf
      Instance: Development id: 6a40d30835ca576ca0e055fd has_config: true is_provisioned: true
      Instance: Production id: 6a40d309deeddd0df60883be has_config: true is_provisioned: false

Comando: powersync fetch status --instance-id=6a40d30835ca576ca0e055fd --output=json
Resultado: Exit code 0
Salida sanitizada:
  {
    "connected": true,
    "errors": [],
    "active_rules_version_label": 4,
    "active_rules_errors": [],
    "sync_config_source": "config",
    "service_version": "1.28.1"
  }
```

---

## 7. Clasificación Epistémica y Desglose de Pendientes

### A. Confirmado
1. **Lógica de Dominio y Suite Local:** 197 pruebas unitarias (`shared` y `app`) y 12 de infraestructura aprobadas al 100% en el HEAD local de QA; `typecheck` y `lint` sin errores.
2. **Historial de Despliegue Remoto (Histórico):** Migraciones 0001–0016 aplicadas en Supabase `pqxvttkyevbkfdhmcmxu` en una sola transacción (`8aa2f82a…115a`).
3. **Seguridad y RLS (Histórico / Estático):** 8 tablas de dominio con RLS habilitado estándar; permisos DELETE/TRUNCATE revocados de roles cliente; esquema `private` protegido contra PostgREST (406).
4. **Barrera de Clientes Anteriores (Histórico / Estático):** Statement trigger `exigir_lote_sync` en las 8 tablas; rechazo verificado con HTTP 400 y SQLSTATE `23514`.
5. **Configuración de PowerSync Cloud (Metadata Actual):** Instancia `Development` conectada con PostgreSQL sin errores; reglas activas v3 (`powersync/sync-config.yaml`) equivalentes en contenido normalizado a la nube.
6. **Concurrencia SQL e Idempotencia (Histórico):** Demostrada en PostgreSQL con carreras 60+60 (rechazo atómico) y 40+60 (saldo saldado) sin duplicados al reintentar.

### B. Supuesto
*(Ninguna afirmación técnica en esta entrega se basa en supuestos).*

### C. Desconocido (Pendientes de Validación)
1. **Purga Forense en SQLite Local:** Si la revocación de membresía purga físicamente los datos locales en la SQLite de PowerSync (observado en UI en histórico, no auditado forensemente en base local).
2. **Causa del Retraso en Reintento Móvil:** Causa del retardo de ~60 s percibido en emulador físico antes de drenar la subida rechazada tras recuperar red (en el arnés de SDK JS no hay retraso anómalo).
3. **Pérdida de Socket Físico en Hardware:** Comportamiento de desconexión abrupta en el módulo nativo compilado de Android frente a errores de radio o corte de capa 4.
4. **Estado Actual de Secretos EAS:** Estado en vivo de variables en EAS al no disponer de EAS CLI en esta sesión.

### D. Propuesto (Decisiones Administrativas Opcionales)
1. **Restricción Opcional de Publicación PowerSync:** Endurecimiento técnico opcional de acotar `powersync FOR ALL TABLES` a las 8 tablas de dominio mediante `ALTER PUBLICATION`. No autorizada y no requerida para el cierre del MVP1.
2. **Depuración de Archivos Legacy:** Conservación de bases SQLite sin cifrar en disco local de desarrollo hasta recibir orden expresa de borrado.

### E. Pendientes por Tipo de Acción Requerida
| Tipo de Pendiente | Tarea Específica | Rol Encargado |
|---|---|---|
| **Revisión Externa** | Coordinación técnica de PR #37 y revisión de contrato de transporte con `lmilo`. | Coordinador / lmilo |
| **Gobernanza / Secretos** | Entrega segura de credenciales de desarrollo a `lmilo` por canal fuera de banda (Checkpoint B.0). | Coordinador / Usuario |
| **Decisión de Usuario** | Evaluar en fase de hardening si se aplica la migración opcional de publicación PostgreSQL. | Usuario |
| **Prueba Nativa (Pospuesta)** | Repetición de concurrencia en 2 dispositivos sobre APK actual y verificación forense de purga SQLite tras revocación. | QA (Fase Android) |

---

*Fin del informe corregido.*
