# Informe de Aceptación No Nativa de Issue #24 y Preparación de Issue #6

- **Fecha:** 2026-11-07  
- **Worktree QA:** `C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests`  
- **Rama Local QA:** `feature/qa-tests` (HEAD local: `8bc99b3f1c41626d5686c34fae4a7aaef0e3f3da`)  
- **Checkout Orquestador:** `C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main` (Rama `orchestration/issue-26`, HEAD `c49c0ed...`, base inicial `532bca5`)  
- **Directiva del Usuario:** Continuar con los demás issues y posponer la validación nativa de Android para una fase posterior. Entorno estrictamente sin producción, sin mutaciones y sin exposición de credenciales.  
- **Destino del Informe:** [`docs/qa/2026-11-07-issue24-readiness.md`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/docs/qa/2026-11-07-issue24-readiness.md)

---

## 1. Resumen Ejecutivo y Metodología de Validación

El presente informe consolida la **aceptación no nativa del Issue #24** (*Revisar y desplegar el protocolo de sincronización atómica v1*) y concreta la **preparación técnica pendiente del Issue #6** (*Llenar .env, compartir keys y verificar sync 2 dispositivos*), dando cumplimiento a la directiva del usuario de continuar con la verificación no nativa y posponer las pruebas sobre hardware/emulador Android.

### Reglas de Seguridad y Límites Aplicados
1. **Invarianza de Entorno:** Ninguna operación destructiva, mutante o DDL/DML administrativo fue ejecutada contra el backend remoto ni contra bases locales. Se conservan intactos todos los reportes, fixtures e historiales existentes.
2. **Protección Cero de Credenciales:** No se imprimieron tokens, cookies, contraseñas ni URLs con credenciales embebidas. Las consultas de metadatos remotos se ejecutaron exclusivamente en modo de solo lectura mediante herramientas oficiales preconfiguradas (`powersync` CLI 0.10.3).
3. **Distinción Epistémica Estricta:** Toda aseveración se desglosa según las categorías canónicas del proyecto: **Confirmado**, **Supuesto**, **Desconocido** y **Propuesto**, distinguiendo taxativamente entre *evidencia histórica*, *evidencia actual de esta sesión* y *brechas pendientes*.

---

## 2. Matriz de Aceptación Exhaustiva: Issue #24

A continuación se contrasta cada criterio formal del Issue #24 contra las migraciones reales, la configuración de PowerSync, las pruebas automatizadas y los artefactos de verificación:

| # | Criterio de Aceptación | Evidencia Histórica (2026-10-29 / 2026-10-31) | Evidencia Actual de Esta Sesión (2026-11-07) | Brecha Pendiente y Tipo de Bloqueo | Estado Categorizado |
|---|---|---|---|---|---|
| **1** | **Abrir y revisar PR pequeño contra feat/edav-sync-cifrado; coordinar con lmilo porque afecta la subida de las 8 tablas** | • Rama `feat/edav-sync-atomico` (`d450671`) integrada en `integracion/mvp1-prioridades` y fusionada en `main` mediante PR [#29](https://github.com/FPI-App/vaulto/pull/29).<br>• Fixtures y extensiones QA abiertas en PR [#37](https://github.com/FPI-App/vaulto/pull/37). | • Inspección estática del contrato de subida en [`SupabaseConnector.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/src/lib/sync/SupabaseConnector.ts#L48-L72): maneja atómicamente las 8 tablas de dominio (`espacio`, `espacio_miembro`, `perfil`, `cuenta`, `categoria`, `movimiento`, `deuda`, `pago`).<br>• 22 pruebas unitarias en [`SupabaseConnector.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/src/lib/sync/SupabaseConnector.test.ts) pasan al 100%. | • **Revisión Externa:** Coordinación y aprobación técnica formal con `lmilo` sobre el transporte compartido y PR #37. Por directiva de AGENTS.md, QA no contacta a colaboradores externos directamente. | **Confirmado en código y fusionado en main (PR #29); Pendiente de revisión formal externa con lmilo** |
| **2** | **Verificar CI del SHA exacto o su sucesor revisado** | • GitHub Actions aprobó SHA base y sucesores (ej. run 41253551479 en PR #37 sobre `55c65d6` en 43 s; run 41192959696 sobre `b721bab` en 41 s). | • `pnpm test`: 197 pruebas pasadas (79 shared en 6 suites + 118 app en 17 suites; 0 fallos).<br>• `node --test scripts/*.test.mjs`: 12 pruebas de scripts pasadas (0 fallos).<br>• `pnpm typecheck`: Exit code 0 (limpio).<br>• `pnpm lint`: Exit code 0 (limpio). | • Ninguna en capa estática/no nativa. | **Confirmado** |
| **3** | **Inspeccionar en solo lectura el destino remoto, migraciones aplicadas, grants y esquema private no expuesto** | • `docs/validaciones/2026-10-29/despliegue-remoto.json`: Proyecto `pqxvttkyevbkfdhmcmxu` con migraciones 0001–0016 aplicadas.<br>• RLS activo en las 8 tablas del dominio; 0 concesiones DELETE/TRUNCATE para roles clientes.<br>• `postgrest-private.json`: `Accept-Profile: private` devolvió HTTP 406 (`PGRST106`). | • `powersync fetch instances`: Instancia Cloud `Development` (`6a40d30835ca576ca0e055fd`) vinculada, `has_config: true`, `is_provisioned: true`.<br>• `powersync fetch status`: Conexión PostgreSQL activa (`connected: true`, `errors: []`), réplica inicial completa, `service.version: 1.28.1`, `active_sync_rules.version_label: 4`.<br>• `powersync fetch config`: `jwks_uri: https://pqxvttkyevbkfdhmcmxu.supabase.co/auth/v1/.well-known/jwks.json`, `sslmode: verify-full`.<br>• Inspección de migraciones [`0012`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/migrations/0012_aplica_lotes_sync_atomicos.sql) y [`0013`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/migrations/0013_refuerza_lotes_y_registra_cancelaciones.sql): `private.vaulto_sync_lote` tiene RLS forzado (`force row level security`), política de usuario estricta y grants limitados a `authenticated`. | • Ninguna en inspección de solo lectura de metadatos y código. | **Confirmado (en modo solo lectura y estático)** |
| **4** | **Preparar y autorizar despliegue coordinado: clientes nuevos requieren RPC y clientes antiguos no escriben directamente tras 0012** | • Manifiesto transaccional preparado en `scripts/prepare-mvp1-deployment.mjs` con lock asesor y chequeo estricto del historial 0001–0005.<br>• Aplicado exitosamente el 2026-10-29 con código de salida 0.<br>• Verificado en `issue24-old-client-verified.json`: escritura directa `POST /rest/v1/categoria` rechazada con HTTP 400 y SQLSTATE `23514` por statement trigger `exigir_lote_sync`, 0 filas insertadas. | • Verificación unitaria de [`prepare-mvp1-deployment.test.mjs`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/scripts/prepare-mvp1-deployment.test.mjs): aprueba en 8 ms.<br>• Inspección de trigger statement en [`0012_aplica_lotes_sync_atomicos.sql:160-178`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/migrations/0012_aplica_lotes_sync_atomicos.sql#L160-L178): las 8 tablas tienen trigger `BEFORE INSERT OR UPDATE` que exige `current_setting('vaulto.sync_protocol', true) = '1'`.<br>• Cliente actual en [`SupabaseConnector.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/src/lib/sync/SupabaseConnector.ts#L69-L72) usa exclusivamente `aplicar_lote_sync` y `cancelar_lote_abono`. | • **Decisión de Usuario:** La propuesta de restringir la publicación `powersync FOR ALL TABLES` (creada en 0003) permanece como propuesta pendiente de decisión administrativa (ver Sección 4). No bloquea la validez del criterio histórico. | **Confirmado (despliegue coordinado y barrera a clientes antiguos plenamente activos)** |
| **5** | **Aplicar únicamente cambios aprobados y verificar RPC mediante PostgREST, RLS, replicación PowerSync e idempotencia** | • Replay idempotente validado en `issue24-25-http-response-loss.json`: reintento tras socket destruido devolvió `already_applied` con 1 sola fila persistida.<br>• `e2e-android-autenticado.json`: replicación PowerSync convergente en 2 dispositivos. | • `powersync fetch config`: Reglas desplegadas en la nube tienen hash SHA-256 `293764b05f210c6bf3064bb911afcb596ad517e44ca58e4339b12100a355470c`, coincidente **al 100% byte a byte** con [`powersync/sync-config.yaml`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/powersync/sync-config.yaml) (Sync Streams v3).<br>• 4 pruebas unitarias en [`SyncRecoveryStore.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/src/lib/sync/SyncRecoveryStore.test.ts) y 22 en [`SupabaseConnector.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/src/lib/sync/SupabaseConnector.test.ts) validan el protocolo 1 y el manejo estricto de recibos. | • **Prueba Nativa:** Comprobación de pérdida abrupta de socket físico en hardware real (no proxy HTTP sintético ni doble de prueba), pospuesta con la fase Android. | **Confirmado en backend, RPC, RLS y sincronización; Pendiente de prueba de pérdida de respuesta física en hardware nativo** |
| **6** | **Validar concurrencia 60+60 y 40+60 sobre principal 100 con datos sintéticos; sin duplicados al reintentar** | • Capa PostgreSQL: `carreras-sql-qa.json` (`test-sync-concurrency.mjs` con dos conexiones simultáneas) confirmó que 60+60 aplica 1 lote y rechaza el sobrepago con `23514`; 40+60 salda la deuda en 0; ambos reintentos son idempotentes.<br>• Capa Móvil / PowerSync: `e2e-android-autenticado.json`: probado en vivo en 2 emuladores (`emulator-5554` y `emulator-5556`) con usuarios sintéticos A y B en el mismo espacio. 60+60 offline aplicó en D1 y rechazó en D2 con 23514; anulación en UI y abono de 40 saldó deuda (servidor con 11 lotes applied + 1 cancelled). | • Inspección de locks en [`0013_refuerza_lotes_y_registra_cancelaciones.sql:90-92`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/migrations/0013_refuerza_lotes_y_registra_cancelaciones.sql#L90-L92): `perform pg_advisory_xact_lock(hashtextextended('vaulto-sync:' || v_space::text, 0));` serializa por espacio, garantizando atomicidad.<br>• [`recuperacionAbonosRechazados.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/src/lib/sync/recuperacionAbonosRechazados.test.ts) (9 pruebas) valida la lógica cliente ante 23514. | • **Prueba Nativa:** Repetición de la prueba concurrente de dos dispositivos sobre el build móvil actual (pospuesta para fase Android). | **Confirmado históricamente en SQL y 2 dispositivos móviles; Pendiente de repetición nativa en build actual** |

---

## 3. Preparación Concreta de Issue #6 (Sin Android)

El Issue #6 (*Llenar .env, compartir keys y verificar sync 2 dispositivos*) presenta el siguiente balance técnico y de gobernanza:

### 3.1 Estado de Variables de Entorno y Conectividad
- **Variables de Entorno Locales:**
  El script de diagnóstico [`scripts/check-infra.mjs`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/scripts/check-infra.mjs) valida de forma segura si `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_POWERSYNC_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o `ANON_KEY`) están configuradas. En este checkout de QA, dichas variables locales no están presentes en archivos `.env` (medida de seguridad estricta para prevenir fugas accidentales al repositorio).
- **Entornos EAS y Nube Configurados:**
  Las credenciales reales del entorno de desarrollo se encuentran vinculadas en EAS Secrets (`edav404s-team`), y las sondas de PowerSync Cloud confirman que el endpoint `https://pqxvttkyevbkfdhmcmxu.supabase.co` se encuentra activo y respondiendo a la replicación.
- **Pruebas de Diagnóstico:**
  La suite [`scripts/check-infra.test.mjs`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/scripts/check-infra.test.mjs) (8 pruebas) pasa al 100%, verificando que no se impriman claves ni se toleren URLs inválidas o con tokens embebidos.

### 3.2 Purga Local al Revocar Membresía (Pendiente Técnico Identificado)
- **Comportamiento en UI (Histórico Confirmado):**
  En la validación `e2e-android-autenticado.json` (2026-10-30), se asignó una membresía sintética al usuario B en el espacio del usuario A y posteriormente se revocó (`UPDATE public.espacio_miembro SET deleted_at = now()`). En la interfaz móvil, B volvió a su espacio vacío inmediatamente sin necesidad de reiniciar la app.
- **Análisis de las Sync Rules y Mecanismo PowerSync:**
  En [`powersync/sync-config.yaml`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/powersync/sync-config.yaml):
  ```yaml
  with:
    user_spaces: |
      SELECT espacio_id FROM espacio_miembro
      WHERE user_id = auth.user_id() AND deleted_at IS NULL
  queries:
    - SELECT * FROM cuenta WHERE espacio_id IN user_spaces
    - SELECT * FROM movimiento WHERE espacio_id IN user_spaces
    - SELECT * FROM deuda WHERE espacio_id IN user_spaces
    - SELECT * FROM pago WHERE espacio_id IN user_spaces
  ```
  Al marcarse `deleted_at IS NOT NULL`, el espacio revocado deja de formar parte de `user_spaces`. En el protocolo de PowerSync Sync Streams, la exclusión de una fila de la consulta de replicación instruye al cliente a emitir una operación `DELETE` local sobre la base SQLite.
- **Brecha / Pendiente Exacto:**
  El informe histórico catalogó este punto como:
  > *«Supuesto: la revocación purga de la réplica local de B las filas del espacio de A (sync rules); solo se verificó en la UI.»*
  Falta verificar a nivel forense sobre el archivo SQLite local (`vaulto.<userIdB>.sqlite`) que las tablas `cuenta`, `movimiento`, `categoria`, `deuda` y `pago` eliminen físicamente (o marquen borrados) los registros pertenecientes al espacio revocado, demostrando que no quedan datos retenidos en la base local del usuario desvinculado.
- **Clasificación:** **Pendiente de prueba nativa / auditoría forense de SQLite en dispositivo**.

### 3.3 Entrega Segura y Checkpoint a lmilo (Pendiente de Gobernanza)
- **Criterio de Issue #6:**
  > *«Completar .env (URL, ANON_KEY, POWERSYNC_URL), compartir keys con lmilo por canal seguro (NO al repo). Avisar a lmilo: spine LIVE. Confirmar entrega segura de configuración a lmilo y checkpoint B.0, sin publicar secretos.»*
- **Estado Actual y Salvaguarda de Seguridad:**
  - Conforme a la directiva de AGENTS.md y al encargo de QA, **QA no contacta a colaboradores externos ni comparte secretos**.
  - Este punto se declara formalmente como **Pendiente de Coordinación Externa / Decisión del Coordinador**: El coordinador (o el usuario) deberá suministrar a `lmilo` por un canal seguro fuera de banda (e.g. gestor de contraseñas de equipo o variable cifrada de CI) las variables del backend para permitirle configurar su entorno local y formalizar el hito Checkpoint B.0.

---

## 4. Decisión Pendiente Separada: Propuesta de Restricción de Publicación PowerSync

En la migración inicial [`supabase/migrations/0003_powersync_setup.sql`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/migrations/0003_powersync_setup.sql), la publicación de PostgreSQL se definió de forma amplia:
```sql
CREATE PUBLICATION powersync FOR ALL TABLES;
```
Esto genera que el replication slot envíe los cambios del WAL de todas las tablas de la base de datos (incluidas `auth`, `vault` y el esquema `private`) hacia el servicio PowerSync.

### Evaluación Técnica y Estado
1. **Propuesta de Hardening (No Autorizada):**
   Se propuso anteriormente restringir la publicación exclusivamente a las 8 tablas de dominio mediante una migración SQL:
   ```sql
   ALTER PUBLICATION powersync SET TABLE public.espacio, public.espacio_miembro, public.perfil,
     public.cuenta, public.categoria, public.movimiento, public.deuda, public.pago;
   ```
2. **Impacto en los Criterios de Aceptación:**
   Esta propuesta es **NO AUTORIZADA** y **NO es necesaria** para declarar cumplidos los criterios históricos de aceptación del Issue #24 ni del Issue #6, debido a que:
   - Las reglas de sincronización en PowerSync Cloud ([`powersync/sync-config.yaml`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/powersync/sync-config.yaml)) consultan y replican única y exclusivamente las 8 tablas de `public` delimitadas por `user_spaces` y `auth.user_id()`. PowerSync no entrega datos de `private`, `vault` ni `auth` a ningún cliente móvil.
   - PostgREST bloquea cualquier intento de consulta al esquema `private` con HTTP 406 (`PGRST106`).
   - La tabla `private.vaulto_sync_lote` tiene RLS habilitado y forzado (`force row level security`) con política estricta por `user_id = auth.uid()`.
3. **Resolución:**
   Se documenta como una **Decisión de Seguridad / Arquitectura Pendiente** a evaluar por el usuario y el equipo para el pase a producción, sin constituir un bloqueo funcional del MVP1.

---

## 5. Hallazgos Verificables y Fixes Propuestos (Sin Modificación de Producto)

Durante la inspección técnica rigurosa de los archivos de configuración y scripts, se identificaron los siguientes hallazgos:

### Hallazgo 1: Desfase entre `powersync/sync-config.yaml` y `supabase/sync_rules.yaml`
- **Evidencia:**
  - Al consultar la configuración activa de PowerSync Cloud mediante `powersync fetch config --instance-id=6a40d30835ca576ca0e055fd --output=json`, el contenido de `syncRules` tiene un hash SHA-256 (`293764b05f210c6bf3064bb911afcb596ad517e44ca58e4339b12100a355470c`) que es **idéntico byte a byte** a [`powersync/sync-config.yaml`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/powersync/sync-config.yaml), el cual utiliza el formato moderno **Sync Streams (Edition 3)**.
  - En contraste, el archivo histórico [`supabase/sync_rules.yaml`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/sync_rules.yaml) aún conserva la sintaxis previa de buckets v2 (`bucket_definitions`), generando inconsistencia entre la documentación de infraestructura del backend y el servicio desplegado.
- **Fix Propuesto:**
  Sin modificar código de producto en esta sesión, se recomienda que el equipo unifique ambos archivos mediante un enlace simbólico o reemplazando `supabase/sync_rules.yaml` con el contenido canónico de `powersync/sync-config.yaml`, o documentando formalmente en `supabase/README.md` que `powersync/sync-config.yaml` es la única fuente de verdad desplegada en la nube.

### Hallazgo 2: Sincronización de Perfiles en Espacios Compartidos en Reglas v3
- **Evidencia:**
  - En la regla histórica v2 (`supabase/sync_rules.yaml`), el bucket `espacios_compartidos` incluía:
    `SELECT * FROM public.perfil WHERE espacio_id = bucket.id`
    lo que permitía a cualquier miembro del espacio descargar los datos de perfil de sus compañeros de espacio.
  - En la regla desplegada v3 ([`powersync/sync-config.yaml:18`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/powersync/sync-config.yaml#L18)), la consulta está restringida a:
    `SELECT * FROM perfil WHERE id = auth.user_id()`
  - Esto significa que actualmente los usuarios sincronizan únicamente su propio perfil, lo cual es suficiente para el MVP1 monousuario/familiar básico, pero impedirá visualizar avatares o nombres de terceros en un espacio colaborativo cuando se amplíe la funcionalidad multiusuario.
- **Fix Propuesto:**
  Para futuras iteraciones del Track B (colaboración multiusuario activa), evaluar ampliar la consulta de perfil en `sync-config.yaml` a:
  `SELECT * FROM perfil WHERE id = auth.user_id() OR espacio_id IN user_spaces`
  (acompañado de una política RLS correspondiente si se amplían los permisos).

---

## 6. Comandos Propios Ejecutados y Evidencia Sanitizada

A continuación se registran los comandos ejecutados por QA en esta sesión, con sus salidas mínimas sanitizadas para asegurar reproducibilidad y estricto cumplimiento de no exposición de secretos:

### 6.1 Pruebas de Unidad y Dominio del Workspace
```text
Comando: pnpm test
Resultado: Exit code 0
Detalle:
  - packages/shared: 6 suites, 79 tests pasados (1.23 s)
    ✓ src/domain/saldo.test.ts (19 tests)
    ✓ src/domain/movimiento.test.ts (16 tests)
    ✓ src/domain/deudas.test.ts (6 tests)
    ✓ src/domain/categorias.test.ts (8 tests)
    ✓ src/domain/money.test.ts (21 tests)
    ✓ src/domain/vencimiento.test.ts (9 tests)
  - @vaulto/app: 17 suites, 118 tests pasados (3.10 s)
    ✓ src/lib/sync/SupabaseConnector.test.ts (22 tests)
    ✓ src/features/deudas/data/deudasRepo.test.ts (6 tests)
    ✓ src/features/deudas/data/deudasSelectors.test.ts (4 tests)
    ✓ src/lib/sync/recuperacionAbonosRechazados.test.ts (9 tests)
    ✓ src/features/cuentas/data/cuentasRepo.test.ts (17 tests)
    ✓ src/features/categorias/data/categoriasRepo.test.ts (9 tests)
    ✓ src/features/deudas/data/calcularTotalesDeudas.test.ts (4 tests)
    ✓ src/features/perfil/perfilRepo.test.ts (3 tests)
    ✓ src/features/onboarding/onboardingRepo.test.ts (6 tests)
    ✓ src/lib/sync/SyncRecoveryStore.test.ts (4 tests)
    ✓ src/lib/db/databaseKeys.test.ts (7 tests)
    ✓ src/features/movimientos/data/movimientosRepo.test.ts (3 tests)
    ✓ src/lib/db/DatabaseSessions.test.ts (4 tests)
    ✓ src/lib/db/LegacyDatabaseMigration.test.ts (4 tests)
    ✓ src/lib/auth/parseAuthCallback.test.ts (9 tests)
    ✓ src/features/perfil/datosPerfil.test.ts (4 tests)
    ✓ src/features/deudas/data/resolverSaldoDeuda.test.ts (3 tests)
  - Total: 197 tests pasados, 0 fallados
```

### 6.2 Pruebas de Validación de Infraestructura y Scripts
```text
Comando: node --test scripts/*.test.mjs
Resultado: Exit code 0
Detalle:
  - scripts/check-infra.test.mjs: 8 tests pasados (48.8 ms)
    ✔ detecta variables faltantes sin imprimir valores
    ✔ acepta la publishable que escribe EAS por encima de una anon antigua
    ✔ rechaza secretos y JWT service_role en la configuración cliente
    ✔ admite una anon legacy y URLs HTTP solo de red local
    ✔ rechaza URLs con credenciales y placeholders
    ✔ un chequeo con configuración inválida no llama a la red
    ✔ consulta salud y liveness sin imprimir respuestas o claves
    ✔ los fallos de red se sanitizan y los HTTP fallidos no se declaran saludables
  - scripts/prepare-mvp1-deployment.test.mjs: 1 test pasado (8.0 ms)
    ✔ prepara una sola transacción con historial esperado y todas las migraciones pendientes
  - scripts/test-rls-local.test.mjs: 3 tests pasados (5.6 ms)
    ✔ solo acepta el contenedor etiquetado, activo y sin puertos publicados
    ✔ no confunde salida psql sin errores con una suite pgTAP aprobada
    ✔ solo aplica migraciones añadidas, nunca reconstruye una base divergente
  - Total: 12 tests pasados, 0 fallados (duración total 273 ms)
```

### 6.3 Verificación de Tipos TypeScript y Linter
```text
Comando: pnpm typecheck
Resultado: Exit code 0
Detalle: packages/shared y app limpios sin errores de tipado.

Comando: pnpm lint
Resultado: Exit code 0
Detalle: eslint en packages/shared y expo lint en app limpios sin advertencias.
```

### 6.4 Diagnóstico de Entorno (Modo Seguro y de Solo Lectura)
```text
Comando: node scripts/check-infra.mjs
Resultado: Exit code 1 (Esperado en entorno de testing seguro sin archivos .env locales comiteados)
Salida sanitizada:
  EXPO_PUBLIC_SUPABASE_URL: falta configurar
  EXPO_PUBLIC_POWERSYNC_URL: falta configurar
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY (o EXPO_PUBLIC_SUPABASE_ANON_KEY): falta configurar
  Este chequeo no aplica migraciones ni verifica sesiones, RLS o sync entre dispositivos.
```

### 6.5 Inspección de Solo Lectura de PowerSync Cloud CLI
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

Comando: powersync fetch config --instance-id=6a40d30835ca576ca0e055fd --output=json
Resultado: Exit code 0
Cotejo de integridad:
  - Deployed rules SHA-256 (LF trim): 293764b05f210c6bf3064bb911afcb596ad517e44ca58e4339b12100a355470c
  - Local powersync/sync-config.yaml SHA-256 (LF trim): 293764b05f210c6bf3064bb911afcb596ad517e44ca58e4339b12100a355470c
  - Coincidencia exacta de contenido: TRUE (100% idéntico)
```

---

## 7. Clasificación Epistémica y Desglose de Pendientes

Para garantizar que el coordinador y el usuario dispongan de una visión clara sin ambigüedades entre implementación técnica y aceptación formal, se clasifican los estados finales:

### A. Confirmado
1. **Lógica de Dominio y Suite de Pruebas:** 197 pruebas unitarias (`shared` y `app`) y 12 de infraestructura aprobadas al 100%; `typecheck` y `lint` sin errores.
2. **Despliegue Backend de Migraciones:** Historial 0001–0016 aplicado en Supabase `pqxvttkyevbkfdhmcmxu` en una sola transacción (`8aa2f82a…115a`).
3. **Seguridad y RLS:** 8 tablas de dominio con RLS forzado; permisos DELETE/TRUNCATE revocados de roles cliente; esquema `private` protegido contra PostgREST (406).
4. **Barrera de Clientes Anteriores:** Statement trigger `exigir_lote_sync` activo en las 8 tablas; rechazo verificado con HTTP 400 y SQLSTATE `23514`.
5. **Configuración de PowerSync:** Instancia `Development` conectada con PostgreSQL sin errores; reglas activas v3 (`powersync/sync-config.yaml`) coinciden al 100% con la nube.
6. **Concurrencia SQL e Idempotencia:** Demostrada en PostgreSQL con carreras 60+60 (rechazo atómico) y 40+60 (saldo saldado) sin duplicados al reintentar.

### B. Supuesto
1. **Purga Física en SQLite Local:** Se asume que la revocación de membresía elimina del almacenamiento local SQLite las filas pertenecientes al espacio revocado (demostrado en UI en `e2e-android-autenticado.json`, pero no auditado forensemente en base de datos local).

### C. Desconocido
1. **Causa del Retraso en Reintento Móvil:** Causa del retardo de ~60 s percibido en emulador físico antes de drenar la subida rechazada tras recuperar red (en el arnés de SDK JS el bucle reintenta de inmediato tras recibir la primera línea de sync).
2. **Pérdida de Socket Físico en Hardware:** Comportamiento de desconexión abrupta en el módulo nativo compilado de Android frente a errores de radio o corte de capa 4 (probado en proxy HTTP sintético y arnés JS).

### D. Propuesto (Decisiones Administrativas Pendientes)
1. **Restricción de Publicación PowerSync:** Propuesta técnica de restringir `powersync FOR ALL TABLES` a las 8 tablas de dominio mediante `ALTER PUBLICATION`. Es una propuesta no autorizada que no obstaculiza el criterio histórico y queda pendiente de decisión de arquitectura.
2. **Depuración de Archivos Legacy:** Conservación de bases SQLite sin cifrar en disco local de desarrollo hasta recibir orden y autorización expresa de borrado.

### E. Pendientes por Tipo de Acción Requerida
| Tipo de Pendiente | Tarea Específica | Rol Encargado |
|---|---|---|
| **Revisión Externa** | Coordinación técnica de PR #37 y revisión de contrato de transporte con `lmilo`. | Coordinador / lmilo |
| **Gobernanza / Secretos** | Entrega segura de configuración y credenciales de desarrollo a `lmilo` por canal fuera de banda (Checkpoint B.0). | Coordinador / Usuario |
| **Decisión de Usuario** | Autorizar o descartar migración de endurecimiento de publicación PostgreSQL (`ALTER PUBLICATION powersync`). | Usuario |
| **Prueba Nativa (Pospuesta)** | Repetición de concurrencia en 2 dispositivos sobre APK actual y verificación forense de purga SQLite tras revocación. | QA (Fase Android) |

---

*Fin del informe de preparación y aceptación no nativa.*
