# Vaulto — Informe de Línea Base, Inventario de Entorno y Matriz de Aceptación (#25)

**Fecha:** 2026-11-07  
**Rol:** QA Independiente Antigravity  
**Rama QA:** `feature/qa-tests` (SHA `42a761e3274b07bff0c73b5ef3bf9892f3f9c94a`)  
**Rama Orquestador:** `orchestration/issue-26` (SHA base `8702e8f157c2ab207912fabec8c5cc7b371e8312`, SHA revisado `2e2f8846aa6655ea3c8bcf5d9027bc8247e90a01`)  
**Destino:** [`docs/qa/2026-11-07-baseline-acceptance.md`](file:///C:/Users/Emman/orca/workspaces/Vaulto/QA-Antigravity-Tests/docs/qa/2026-11-07-baseline-acceptance.md)  

---

## 1. Comparativa de Ramas y Estado de Commits

De conformidad con las instrucciones de orquestación, se inspeccionaron los estados Git de ambos worktrees sin realizar operaciones de integración (`merge`), `checkout` ni `rebase`.

| Parámetro | Worktree QA (`QA-Antigravity-Tests`) | Worktree Orquestador (`ORQUESTADOR-Codex-Main`) |
|---|---|---|
| **Rama actual** | `feature/qa-tests` | `orchestration/issue-26` |
| **Commit HEAD** | `42a761e3274b07bff0c73b5ef3bf9892f3f9c94a` | `2e2f8846aa6655ea3c8bcf5d9027bc8247e90a01` (base `8702e8f`) |
| **Ancestro común** | `bb16bb5efd11ad7e1cb03d053363980baf9b71e8` | `bb16bb5efd11ad7e1cb03d053363980baf9b71e8` |
| **Diferencia de commits** | 6 commits por delante del ancestro (reportes y análisis de brechas) | 20 commits por delante del ancestro (harness de subida, PR #37, DEV #25) |
| **Calidad local ejecutada** | `pnpm test`: 197/197 pasados (79 shared + 118 app); `typecheck`: 0 errores; `lint`: 0 errores | `vitest run src/lib/sync`: 41/41 pasados; `qaSyncRecovery`: 13/13 pasados |
| **Archivos en modificación activa** | Ninguno (árbol limpio, solo carpeta `scratch/` no rastreada) | DEV Claude editando `app/src/lib/sync/reactivacionSubida.test.ts` |

---

## 2. Objetivo 1: Inventario de Entorno y Fijación de Versión (Android / Metro)

### 2.1 Verificación de Puertos y Servicios de Red
- **Comando `orca ports`**: Ejecutado de forma segura. Resultado: `No listening ports found. host=local`.
- **Inspección de puertos TCP en escucha local**:
  - Puerto `5037`: **Activo (Listening)** (PID `13188`, proceso `adb.exe` en `C:\Users\Emman\AppData\Local\Android\Sdk\platform-tools\adb.exe`). Demonio ADB activo en el sistema.
  - Puertos Metro/DevServer (`8081`, `8082`, `8086`, `19000`, `19001`, `19002`): **Inactivos (Ninguno en escucha)**.
  - **Estado de Metro**: **Inactivo**. No hay servidor Metro ni proceso Node sirviendo bundle JavaScript actualmente en esta máquina.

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
- **Pregunta mínima indispensable para el coordinador / usuario:**
  > *¿Cuál es el identificador de build (EAS Build ID o fecha/hash del commit con el que se compiló el APK) que está instalado actualmente en el dispositivo Android, y cuál es la IP/host y worktree donde se ejecutó `npx expo start` al que se conectó?*

---

## 3. Objetivo 2: Matriz de Aceptación Exhaustiva para Issue #25

El Issue #25 (*Resolver abonos rechazados sin bloquear la cola de sincronización*) se analiza a continuación descomponiendo cada criterio de aceptación, contrastando la evidencia histórica contra la evidencia actual e identificando las brechas pendientes exactas.

| # | Criterio de Aceptación | Evidencia Histórica (2026-10-29 / 2026-10-31) | Evidencia Actual (2026-11-07) | Brecha / Caso Faltante | Estado Categorizado |
|---|---|---|---|---|---|
| **1** | **Atomicidad e idempotencia en la corrección/anulación**<br>No descartar transacciones en silencio ni corromper saldos. | • Migraciones `0013_lote_abonos_rpc.sql` a `0016_recuperacion_anulacion.sql`: RPC `cancelar_lote_abono` y trigger `exigir_lote_sync`.<br>• `carreras-sql-qa.json`: concurrencia 60+60 rechazó sobrepago atómicamente con SQLSTATE `23514`.<br>• `issue24-response-loss-ledger.json`: saldo retenido en 40 COP con 1 abono de 60 COP. | • [`SupabaseConnector.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/SupabaseConnector.test.ts) (22 tests) pasa al 100%.<br>• [`recuperacionAbonosRechazados.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/recuperacionAbonosRechazados.test.ts) (9 tests) pasa al 100%.<br>• [`SyncRecoveryStore.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/SyncRecoveryStore.test.ts) (4 tests) pasa al 100%. | Ninguna a nivel de protocolo y backend. | **Confirmado** (Backend, RPCs y Unitarios JS) |
| **2** | **Reconexión automática tras pérdida de red**<br>La subida pendiente debe reanudarse al volver la red sin requerir una nueva escritura CRUD local. | • `e2e-android-autenticado.json`: D2 mostró retraso («aviso retry sin cambio en ~60 s») tras recuperar red; se reinició la app para forzar el drenado.<br>• `issue25-native-reconnect-same-process.json`: en fixture dev se registró reconexión con drenado a outbox 0. | • En Orquestador (`2e2f884`), [`reactivacionSubida.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/reactivacionSubida.test.ts) (casos 3 y 4) valida con el bucle real del SDK (`@powersync/shared-internals` 2.4.0) que la primera línea de sync (`streamingSyncIteration`) dispara `triggerCrudUpload()` y envía la anulación pendiente sin nuevo CRUD local. | Demostrar que el cliente móvil nativo compilado (Rust / SQLCipher) reanuda inmediatamente el conector sin freeze ni espera excesiva de timers al alternar modo avión. | **Confirmado en harness JS del SDK / Desconocido en cliente móvil nativo** |
| **3** | **Anulación pendiente en cambio de cuenta (A → B → A)**<br>La cancelación en A no debe transmitirse a B ni cruzar datos; al volver a A debe completarse. | • `e2e-android-autenticado.json`: secuencia A → B → C → A probada en D2. Cada usuario vio exclusivamente su espacio.<br>• `issue25-native-owner-b.json` y `issue25-native-owner-a-resume.json`: fixture nativo bloqueó acceso cruzado. | • [`SupabaseConnector.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/SupabaseConnector.ts#L19-L25): `requireSession()` valida `session.user.id === this.userId`; si la sesión cambia, aborta con error seguro sin invocar RPCs ajenos.<br>• [`qaSyncRecovery.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/db/qaSyncRecovery.ts#L50-L53) (`accesoResumeSyncQa`): valida `user` y `espacioId`, rechazando con `propietario-distinto`. | Validar en la interfaz de usuario del APK actual que el banner de recuperación persiste y permite retomar la anulación tras reautenticarse como A. | **Confirmado en lógica de dominio y unitarios / Pendiente en UI de APK actual** |
| **4** | **Pérdida de respuesta tras aplicar lote con IDs estables y sin duplicados**<br>Si la respuesta HTTP de `aplicar_lote_sync` o `cancelar_lote_abono` se pierde tras el commit, el reintento debe ser idempotente (`already_applied` / `cancelled`). | • `issue24-25-http-response-loss.json`: corte sintético HTTP tras commit de `cancelar_lote_abono`. El reintento devolvió `{ status: 'cancelled', protocol: 1 }` sin duplicar filas. | • Orquestador commit `2e2f884`: [`reactivacionSubida.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/reactivacionSubida.test.ts) (casos 5 y 6) valida:<br>1) Lote aplicado con respuesta perdida: reenvía mismo `batchId` y mismo payload byte a byte, `applications === 1`, `completes === 1`, 0 duplicados.<br>2) Anulación pedida con respuesta de commit perdida: reenvía lote de anulación idéntico, `cancelCommits === 1`, `completes === 1`, decisión `cancelled`. | Reproducir el corte abrupto de paquete de red tras el commit en el cliente móvil real contra el backend Supabase `pqxvttkyevbkfdhmcmxu`. | **Confirmado en harness JS SDK / Pendiente de verificación de red nativa en dispositivo** |
| **5** | **Concurrencia en dos dispositivos móviles (60 + 60 offline)**<br>D1 aplica 60; D2 recibe rechazo 23514 al reconectar, permite anulación y sincroniza operación posterior. | • `docs/validaciones/2026-10-29/e2e-android-autenticado.json`: ejecutado en `emulator-5554` (D1) y `emulator-5556` (D2) con cuentas reales en Supabase remoto. D1 aplicó 60 COP; D2 fue rechazado con 23514, anuló en UI, y sincronizó egreso posterior de 20.000 COP; historial convergió a saldo 0 con 11 lotes applied y 1 cancelled. | • En la sesión actual no hay emuladores ni dispositivos conectados para reproducir esta prueba.<br>• La lógica del conector y de la tienda de recuperación se mantiene estable en ambos repositorios. | Repetir el escenario de dos dispositivos sobre el APK actual una vez que el coordinador asigne el entorno nativo. | **Confirmado históricamente / Pendiente de repetición en build actual** |

---

## 4. Inspección de Código y Harness de Sincronización en el Orquestador

Se inspeccionaron los archivos del orquestador en modo de solo lectura, fijando el commit [`2e2f8846aa6655ea3c8bcf5d9027bc8247e90a01`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/reactivacionSubida.test.ts) como referencia:

1. [`SupabaseConnector.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/SupabaseConnector.ts):
   - Líneas 49-56: El identificador del lote `batchId` es determinista: `${clientId}:${first.clientId}:${last.clientId}`.
   - Líneas 57-58: Comprueba el estado de recuperación en `vaulto_sync_recovery`. Si `decision === 'requested' || decision === 'cancelled'`, conmuta de `aplicar_lote_sync` a `cancelar_lote_abono`.
   - Líneas 79-82: Acepta estados `cancelled` o `already_applied` para anulaciones, y `applied` o `already_applied` para aplicaciones normales, validando `data.protocol === 1` y `data.batch_id === batchId`.
   - Línea 84: Ejecuta `await transaction.complete()` liberando la cola de PowerSync de manera segura.
2. [`reactivacionSubida.test.ts`](file:///C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main/app/src/lib/sync/reactivacionSubida.test.ts):
   - Emplea `AbstractStreamingSyncImplementation` de `@powersync/shared-internals` para simular el ciclo de vida del SDK real de PowerSync sin alterar lógica de producto.
   - Claude DEV añadió a las 01:10:01 la prueba unitaria para pérdida de respuesta en anulación, y refactorizó el doble `Red` para rastrear llamadas mediante `cancelCalls` y ledger idempotente.
   - Verificación ejecutada por QA: 41/41 pruebas en `src/lib/sync` pasaron en 2.75 s; 13/13 pruebas en `src/lib/db/qaSyncRecovery.test.ts` pasaron en 780 ms.
3. **Observación de límite:** Estas pruebas validan rigurosamente el bucle TypeScript/JS y la máquina de estados local, pero **no sustituyen las pruebas nativas E2E en dispositivo móvil** con SQLite cifrado (SQLCipher) y el motor de streaming nativo.

---

## 5. Próximos Pasos Seguros y Condiciones de Aceptación Nativa

Para avanzar hacia la aceptación final del MVP sin riesgos de colisión entre agentes:

1. **Condición de asignación de dispositivo / Metro:**
   - **No iniciar Metro ni alterar ADB unilateralmente**: Se entrega este inventario al coordinador para que asigne un **único responsable** de la ejecución nativa (evitando conflictos en el puerto `8081` o bloqueos de ADB).
2. **Obtención de la versión del usuario:**
   - Resolver la pregunta formulada en la Sección 2.3 para vincular la confirmación del usuario («el APK abre») con un commit reproducible en el repositorio.
3. **Validación E2E recomendada (Secuencia de 5 pasos seguros):**
   - **Paso 1:** Desplegar development build con commit conocido en un emulador/dispositivo.
   - **Paso 2:** Reproducir colisión offline 60+60 con dos usuarios o dos sesiones sintéticas.
   - **Paso 3:** Solicitar anulación en modo avión («sin red») y validar que la UI presente el estado recuperable.
   - **Paso 4:** Reconectar red y verificar que la subida se reactiva automáticamente sin crear transacciones adicionales.
   - **Paso 5:** Validar que en el servidor remoto el lote figure como `cancelled` o `applied` una única vez, la cola local quede en 0 y el saldo de la deuda sea exacto (40.00 COP).
4. **Seguridad y secretos:**
   - Mantener las bases de datos de Supabase remoto en modo de solo lectura para auditoría. Prohibido ejecutar scripts mutantes o RPCs destructivas que afecten datos de producción o cuentas reales.
