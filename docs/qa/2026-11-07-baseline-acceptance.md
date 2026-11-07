# Vaulto — Informe de Línea Base, Inventario de Entorno y Matriz de Aceptación (#25)

**Fecha:** 2026-11-07  
**Rol:** QA Independiente Antigravity  
**Rama QA:** `feature/qa-tests` (SHA `45560a2`, base previa `42a761e3274b07bff0c73b5ef3bf9892f3f9c94a`)  
**Rama Orquestador:** `orchestration/issue-26` (SHA base inicial `8702e8f157c2ab207912fabec8c5cc7b371e8312`, SHA preliminar DEV `2e2f8846aa6655ea3c8bcf5d9027bc8247e90a01`, SHA final corregido DEV `ca7474d2f381c9486901d75ff809f8cac2a53066`)  
**Destino:** [`docs/qa/2026-11-07-baseline-acceptance.md`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/docs/qa/2026-11-07-baseline-acceptance.md)  

---

## 1. Comparativa de Ramas y Estado de Commits

De conformidad con las instrucciones de orquestación, se inspeccionaron los estados Git de ambos worktrees sin realizar operaciones de integración (`merge`), `checkout` ni `rebase`.

| Parámetro | Worktree QA (`QA-Antigravity-Tests`) | Worktree Orquestador (`ORQUESTADOR-Codex-Main`) |
|---|---|---|
| **Rama actual** | `feature/qa-tests` | `orchestration/issue-26` |
| **Commit HEAD** | `45560a2` (base `42a761e`) | `ca7474d2f381c9486901d75ff809f8cac2a53066` |
| **Ancestro común** | `bb16bb5efd11ad7e1cb03d053363980baf9b71e8` | `bb16bb5efd11ad7e1cb03d053363980baf9b71e8` |
| **Diferencia de commits** | 8 commits por delante del ancestro (reportes y análisis de brechas) | 21 commits por delante del ancestro (harness de subida, PR #37, DEV #25 `2e2f884` y `ca7474d`) |
| **Calidad local ejecutada (evidencia propia)** | `pnpm test`: 197/197 pasados (79 shared + 118 app); `typecheck`: 0 errores; `lint`: 0 errores | `vitest run src/lib/sync src/lib/db/qaSyncRecovery.test.ts`: 54/54 pasados (41 sync + 13 recovery); `typecheck`: 0 errores; `lint`: 0 errores |
| **Archivos en modificación activa** | Ninguno (árbol limpio, solo carpeta `scratch/` no rastreada) | Ninguno tras asentar `ca7474d` (árbol con modificaciones previas aisladas en `app/package.json` y `AGENT_BOARD.md` fuera del commit DEV) |

---

## 2. Objetivo 1: Inventario de Entorno y Fijación de Versión (Android / Metro)

### 2.1 Verificación de Puertos y Servicios de Red
- **Comando `orca ports`**:
  - `orca ports` (sin flags, acotado al workspace local QA): `No listening ports found. host=local`.
  - `orca ports --all` (escaneo completo de todos los listeners del host):
    - Puerto `4040`: `ngrok.exe` (PID 32828, workspace Orquestador Codex-Main).
    - Puerto `5037`: `adb.exe` (PID 13188, `workspace=(none)`). Demonio ADB activo en el sistema.
    - Puertos estándar de desarrollo móvil (`8081`, `8082`, `8086`, `19000`, `19001`, `19002`): **Completamente ausentes** en la tabla del host.
- **Inspección de procesos del sistema (`Win32_Process`)**:
  - Ningún proceso Node corresponde a Metro Bundler o Expo CLI.
- **Estado verificado de Metro**: **Inactivo en todos los puertos y procesos inspeccionados en este host local**.

### 2.2 Verificación de Dispositivos y Emuladores Conectados
- **Ruta ADB verificada**: `C:\Users\Emman\AppData\Local\Android\Sdk\platform-tools\adb.exe`.
- **Comando ejecutado**: `adb devices -l`.
  - **Resultado**: `List of devices attached` (lista vacía).
  - **Dispositivos Android conectados**: **0 dispositivos**.
- **Comando emulador ejecutado**: `emulator.exe -list-avds`.
  - **Resultado**: Salida vacía (0 AVDs configurados/visibles en el perfil activo).

### 2.3 Paquete y Versiones de Builds Registradas
- **Identificador de paquete Android**: `com.vaulto.app` (confirmado en [`app/app.json`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/app/app.json#L14)).
- **Historial de builds EAS documentados** ([`docs/validaciones/2026-10-31/`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/docs/validaciones/2026-10-31/)):
  1. Build EAS `c43c9c15-5167-4ae3-8ecf-7d878efefdf8`: commit base `df2b6a836bcc2a0170732eb823d27f5fcb7b905c`, SHA-256 `371c389d57bc2d3b8814ae39999076d9bc0ab8a3f5eda6b89531033fd2e6241e`, tamaño 311.003.682 bytes. Históricamente registró ANR en el arranque del producto.
  2. Build EAS `9692ce86-65a2-41ee-bd76-b6e3561b6f7b`: commit base `df2b6a836bcc2a0170732eb823d27f5fcb7b905c`, SHA-256 `353045f60559c6ee9aef15309d5e9fafe48b4b2e3669f14c248660044f46a72a`.
- **Evaluación de la versión actual del usuario**:
  - **Categoría:** **Desconocido**.
  - **Justificación:** El usuario confirmó que su APK abre conectado a `npx expo start`. Dicha confirmación reemplaza el bloqueo histórico de ANR como estado reportado. No obstante, no hay ningún dispositivo físico ni emulador conectado a ADB en este host, ningún servidor Metro activo, ni metadatos locales que identifiquen unívocamente el hash del commit o el Build ID del APK instalado en el dispositivo del usuario. Declarar una versión específica sin dicha vinculación física sería inventar una versión.
- **Pregunta mínima formulada para el usuario / coordinador:**
  > *¿Cuál es el identificador de build (EAS Build ID o fecha/hash del commit con el que se compiló el APK) que está instalado actualmente en el dispositivo Android, y cuál es la IP/host y worktree donde se ejecutó `npx expo start` al que se conectó?*  
  *(El coordinador ya transmitió esta solicitud al usuario).*

---

## 3. Objetivo 2: Matriz de Aceptación Exhaustiva para Issue #25

El Issue #25 (*Resolver abonos rechazados sin bloquear la cola de sincronización*) se analiza a continuación descomponiendo cada criterio de aceptación, contrastando la evidencia histórica contra la evidencia actual e identificando las brechas pendientes exactas.

| # | Criterio de Aceptación | Evidencia Histórica (2026-10-29 / 2026-10-31) | Evidencia Actual de Esta Sesión (2026-11-07) | Brecha / Caso Faltante | Estado Categorizado |
|---|---|---|---|---|---|
| **1** | **Atomicidad e idempotencia en la corrección/anulación**<br>No descartar transacciones en silencio ni corromper saldos. | • Migraciones reales en `supabase/migrations/`: [`0012_aplica_lotes_sync_atomicos.sql`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/migrations/0012_aplica_lotes_sync_atomicos.sql) y [`0013_refuerza_lotes_y_registra_cancelaciones.sql`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/supabase/migrations/0013_refuerza_lotes_y_registra_cancelaciones.sql) (RPC `cancelar_lote_abono`, tabla `private.vaulto_sync_lote` con `estado in ('applied', 'cancelled')`, hash SHA-256 de operaciones y error `22023`).<br>• `carreras-sql-qa.json`: concurrencia 60+60 rechazó sobrepago atómicamente con SQLSTATE `23514`.<br>• `issue24-response-loss-ledger.json`: saldo retenido en 40 COP con 1 abono de 60 COP. | • [`SupabaseConnector.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/SupabaseConnector.test.ts) (22 tests) pasa al 100%.<br>• [`recuperacionAbonosRechazados.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/recuperacionAbonosRechazados.test.ts) (9 tests) pasa al 100%.<br>• [`SyncRecoveryStore.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/SyncRecoveryStore.test.ts) (4 tests) pasa al 100%.<br>• *Nota de rigor:* Las pruebas JS validan la máquina de estados cliente, no revalidan PostgreSQL remoto ni RLS en esta sesión. | No se ejecutaron pruebas SQL ni conexiones remotas mutantes hoy. La evidencia de PostgreSQL/RLS es histórica y no fue revalidada en esta sesión. | **Confirmado en lógica cliente/unitarios JS hoy; Confirmado históricamente en backend/PostgreSQL (2026-10-29/30); No revalidado remotamente hoy** |
| **2** | **Reconexión automática tras pérdida de red**<br>La subida pendiente debe reanudarse al volver la red sin requerir una nueva escritura CRUD local. | • `e2e-android-autenticado.json`: D2 mostró retraso («aviso retry sin cambio en ~60 s») tras recuperar red; se reinició la app para forzar el drenado.<br>• `issue25-native-reconnect-same-process.json`: en fixture dev se registró reconexión con drenado a outbox 0. | • En Orquestador (`ca7474d`), [`reactivacionSubida.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/reactivacionSubida.test.ts) (casos 3 y 4) valida con el bucle real del SDK (`@powersync/shared-internals` 2.4.0) que la primera línea de sync (`streamingSyncIteration`) dispara `triggerCrudUpload()` y envía la anulación pendiente sin nuevo CRUD local. | Demostrar que el cliente móvil nativo compilado (Rust / SQLCipher) reanuda inmediatamente el conector sin freeze ni espera excesiva de timers al alternar modo avión en hardware. | **Confirmado en harness JS del SDK / Desconocido en cliente móvil nativo** |
| **3** | **Anulación pendiente en cambio de cuenta (A → B → A)**<br>La cancelación en A no debe transmitirse a B ni cruzar datos; al volver a A debe completarse. | • `e2e-android-autenticado.json`: secuencia A → B → C → A probada en D2 con usuarios sintéticos de prueba (`@vaulto.test`). Cada usuario vio exclusivamente su espacio.<br>• `issue25-native-owner-b.json` y `issue25-native-owner-a-resume.json`: fixture nativo bloqueó acceso cruzado. | • [`SupabaseConnector.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/SupabaseConnector.ts#L19-L25): `requireSession()` valida `session.user.id === this.userId`; si la sesión cambia, aborta con error seguro sin invocar RPCs ajenos.<br>• [`qaSyncRecovery.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/db/qaSyncRecovery.ts#L50-L53) (`accesoResumeSyncQa`): valida `user` y `espacioId`, rechazando con `propietario-distinto`. | Validar en la interfaz de usuario del APK actual que el banner de recuperación persiste y permite retomar la anulación tras reautenticarse como usuario sintético A. | **Confirmado en lógica de dominio y unitarios / Pendiente en UI de APK actual** |
| **4** | **Pérdida de respuesta tras aplicar lote con IDs estables y sin duplicados**<br>Si la respuesta HTTP de `aplicar_lote_sync` o `cancelar_lote_abono` se pierde tras el commit, el reintento debe ser idempotente (`already_applied` / `cancelled`). | • `issue24-25-http-response-loss.json`: corte sintético HTTP tras commit de `cancelar_lote_abono`. El reintento devolvió `{ status: 'cancelled', protocol: 1 }` sin duplicar filas. | • Orquestador commit final `ca7474d`: [`reactivacionSubida.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/reactivacionSubida.test.ts) (casos 5 y 6) valida:<br>1) Lote aplicado con respuesta perdida: reenvía mismo `batchId` y mismo payload byte a byte, `applications === 1`, `completes === 1`, 0 duplicados.<br>2) Anulación pedida con respuesta de commit perdida: reenvía lote de anulación idéntico con `batchId` exacto `[BATCH, BATCH]`, `cancelCommits === 1`, `completes === 1`, decisión `cancelled`. | Reproducir el corte abrupto de paquete de red tras el commit en el cliente móvil real contra el backend Supabase `pqxvttkyevbkfdhmcmxu`. | **Confirmado en harness JS SDK frente a doble simulado / Pendiente de verificación de red nativa en dispositivo** |
| **5** | **Concurrencia en dos dispositivos móviles (60 + 60 offline)**<br>D1 aplica 60; D2 recibe rechazo 23514 al reconectar, permite anulación y sincroniza operación posterior. | • `docs/validaciones/2026-10-29/e2e-android-autenticado.json`: ejecutado en `emulator-5554` (D1) y `emulator-5556` (D2) con usuarios sintéticos de prueba (`@vaulto.test`) creados con Admin API. D1 aplicó 60 COP; D2 fue rechazado con 23514, anuló en UI, y sincronizó egreso posterior de 20.000 COP; historial convergió a saldo 0 con 11 lotes applied y 1 cancelled. | • En la sesión actual no hay emuladores ni dispositivos conectados para reproducir esta prueba.<br>• La lógica del conector y de la tienda de recuperación se mantiene estable en ambos repositorios. | Repetir el escenario de dos dispositivos sobre el APK actual una vez que el coordinador asigne el entorno nativo. | **Confirmado históricamente con usuarios sintéticos / Pendiente de repetición en build actual** |

---

## 4. Revisión Técnica Independiente de las Entregas DEV (`2e2f884` y `ca7474d`)

Se realizó una auditoría técnica en modo de solo lectura sobre las entregas de Claude DEV en el checkout del orquestador:

### 4.1 Evaluación del Commit Preliminar `2e2f884`
1. **Alcance:** Modificó únicamente [`app/src/lib/sync/reactivacionSubida.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/reactivacionSubida.test.ts) e introdujo [`docs/qa/2026-11-07-issue25-dev.md`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/docs/qa/2026-11-07-issue25-dev.md). Ningún archivo de producción fue modificado.
2. **Deficiencias técnicas detectadas en la prueba preliminar:**
   - La prueba añadida (`it('anulación pedida sin red, aplicada en el servidor con la respuesta perdida...')`) registraba `cancelPayloads` (el contenido serializado), pero **no registraba ni comparaba `args.p_lote_id`** en `cancelar_lote_abono`.
   - `cancelCommits` se incrementaba basado en el ordinal global de llamadas (`!repetida` condicionado a `cancelPayloads.length > 1`), en lugar de usar un ledger idempotente indexado por lote.
   - El informe preliminar afirmaba «54 esperadas» en lugar de reportar una ejecución acreditada con conteo verificado.

### 4.2 Evaluación y Validación de la Corrección Final `ca7474d`
El commit [`ca7474d2f381c9486901d75ff809f8cac2a53066`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/reactivacionSubida.test.ts) corrigió integralmente los puntos señalados:
1. **Refuerzo del doble de prueba (`Red`):**
   - Incorporó `cancelCalls: { batchId: string; payload: string }[]`.
   - Implementó `cancelLedger = new Map<string, string>()`: valida que si un lote ya existe en el ledger y recibe un payload diferente, lance SQLSTATE `22023`. Si es nuevo, incrementa `cancelCommits` una sola vez.
2. **Aserciones explícitas de identidad y lote:**
   - `expect(red.cancelCalls.map((call) => call.batchId)).toEqual([BATCH, BATCH])`: comprueba que ambos envíos utilicen el mismo lote solicitado.
   - `expect(red.cancelCalls[1]?.payload).toBe(red.cancelCalls[0]?.payload)`: identidad byte a byte del payload.
   - `expect(red.cancelCommits).toBe(1)` y `expect(completes).toBe(1)`: garantiza commit único en el servidor doble y vaciado único de la cola.
3. **Calidad y límites comprobados:**
   - `git diff --check 8702e8f..ca7474d`: **Limpio (0 advertencias de formato o espacios)**.
   - Solo dos archivos propios modificados en commits DEV (`app/src/lib/sync/reactivacionSubida.test.ts` y `docs/qa/2026-11-07-issue25-dev.md`), sin cambios en código de producción.

---

## 5. Comandos y Evidencia de Ejecución Propia de QA

Para evitar ambigüedades entre conteos históricos reportados y pruebas ejecutadas en esta sesión, se registran los comandos ejecutados por QA con sus salidas exactas:

### 5.1 En Worktree QA (`QA-Antigravity-Tests` — SHA `42a761e` / `45560a2`)
- **Pruebas unitarias de la suite QA:**
  ```text
  Comando: pnpm test
  Resultado: Exit code 0
  Detalle:
    - packages/shared: 6 archivos pasados, 79 pruebas pasadas (1.25 s)
    - @vaulto/app: 17 archivos pasados, 118 pruebas pasadas (3.32 s)
    - Total: 197 pruebas pasadas (0 falladas)
  ```
- **Chequeo de tipos TypeScript:**
  ```text
  Comando: pnpm typecheck
  Resultado: Exit code 0 (packages/shared y app limpios, 0 errores)
  ```
- **Linter:**
  ```text
  Comando: pnpm lint
  Resultado: Exit code 0 (shared eslint src + app expo lint limpios, 0 errores, 0 advertencias)
  ```

### 5.2 En Worktree Orquestador (`ORQUESTADOR-Codex-Main` — SHA Final `ca7474d`)
- **Suite dirigida de sincronización y recuperación (5 archivos):**
  ```text
  Comando: pnpm --dir app exec vitest run src/lib/sync src/lib/db/qaSyncRecovery.test.ts
  Resultado: Exit code 0 (2.67 s)
  Detalle por archivo:
    - src/lib/sync/SyncRecoveryStore.test.ts: 4 tests pasados
    - src/lib/db/qaSyncRecovery.test.ts: 13 tests pasados
    - src/lib/sync/SupabaseConnector.test.ts: 22 tests pasados
    - src/lib/sync/recuperacionAbonosRechazados.test.ts: 9 tests pasados
    - src/lib/sync/reactivacionSubida.test.ts: 6 tests pasados (incluye caso 6 de anulación con pérdida de respuesta)
    - Total: 54 pruebas pasadas (0 falladas)
  ```
- **Chequeo de tipos TypeScript en Orquestador:**
  ```text
  Comando: pnpm --dir ORQUESTADOR-Codex-Main typecheck
  Resultado: Exit code 0 (0 errores)
  ```
- **Linter en Orquestador:**
  ```text
  Comando: pnpm --dir ORQUESTADOR-Codex-Main lint
  Resultado: Exit code 0 (0 errores, 0 advertencias)
  ```

---

## 6. Próximos Pasos Seguros y Condiciones de Aceptación Nativa

1. **Condición de asignación de dispositivo / Metro:**
   - **No iniciar Metro ni alterar ADB unilateralmente**: Se entrega este inventario al coordinador para que asigne un **único responsable** de la ejecución nativa (evitando conflictos en el puerto `8081` o bloqueos de ADB).
2. **Obtención de la versión del usuario:**
   - Esperar la respuesta a la pregunta formulada en la Sección 2.3 para vincular la confirmación del usuario («el APK abre») con un commit reproducible en el repositorio.
3. **Validación E2E recomendada (Secuencia de 5 pasos seguros):**
   - **Paso 1:** Desplegar development build con commit conocido en un emulador/dispositivo.
   - **Paso 2:** Reproducir colisión offline 60+60 con dos usuarios sintéticos de prueba.
   - **Paso 3:** Solicitar anulación en modo avión («sin red») y validar que la UI presente el estado recuperable.
   - **Paso 4:** Reconectar red y verificar que la subida se reactiva automáticamente sin crear transacciones adicionales.
   - **Paso 5:** Validar que en el servidor remoto el lote figure como `cancelled` o `applied` una única vez, la cola local quede en 0 y el saldo de la deuda sea exacto (40.00 COP).
4. **Estado de Issue #25:**
   - **Permanece ABIERTO**: A pesar de que toda la lógica cliente, conector y harnesses JS está verificada y verde, el criterio de aceptación E2E en dispositivo móvil nativo sigue pendiente de validación en hardware/emulador real.
5. **Seguridad y secretos:**
   - Mantener las bases de datos de Supabase remoto en modo de solo lectura para auditoría. Prohibido ejecutar scripts mutantes o RPCs destructivas que afecten datos de producción o cuentas reales.
