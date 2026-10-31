# Reporte de Brechas de Aceptación: Issues #25, #24, #21 y #18

Fecha: 2026-10-31
Rama: `feature/qa-tests`
Autor: QA Antigravity
Destino del informe: `docs/qa/pending-acceptance-25-24-21-18.md`

---

## 1. Inventario de Dispositivos y Estado del Entorno (Solo Lectura)

- **Inventario de dispositivos conectados (ejecución `adb devices` de solo lectura)**:
  ```text
  List of devices attached
  emulator-5554	device
  ```
  - Total de dispositivos conectados: **Exactamente 1 emulador Android (`emulator-5554`)**.
  - No existen otros emuladores o teléfonos conectados al host.
  - **Regla estricta aplicada**: Dado que se dispone de un único emulador Android, **no se reclama validación concurrente de dos dispositivos**. Las pruebas multi-usuario registradas se realizaron de forma secuencial (A → B → A) en el mismo emulador.
- **Plataforma iOS**: **Excluida / No verificada** conforme a la decisión explícita previa del usuario (fuera del alcance del MVP1).
- **Estado de Build y Ejecución Nativa de Producto**:
  - Build EAS 1 (`9692ce86-65a2-41ee-bd76-b6e3561b6f7b`): finalizado, pero falló en el arranque mostrando pantalla blanca por ausencia de la clase nativa `SplashScreenManager` al ocultar el splash.
  - Build EAS 2 (`c43c9c15-5167-4ae3-8ecf-7d878efefdf8`): commit base `df2b6a836bcc2a0170732eb823d27f5fcb7b905c`, instalable con firma coincidente (`adb install -r`).
  - Al ejecutar el producto normal (`com.vaulto.app`), Android registró fallas de inicialización consecutivas (`start timeout state=empty`, PIDs 9070 y 9174) y un bloqueo general `ANR` (PID 9282) antes de inicializar la carga de JavaScript (`docs/validaciones/2026-10-31/native-product-startup.json`).
  - La interfaz de usuario normal del producto (Dashboard de deudas) **no fue renderizada**. La causa raíz permanece como **Desconocida**.
  - Las rutas auxiliares de desarrollo dev-only (`/qa-storage`, `/qa-sync-recovery`) sí operaron aisladamente dentro del entorno dev-client en puerto 8086.

---

## 2. Reconciliación de Criterios de Aceptación por Issue

### Issue #25: Resolver abonos rechazados sin bloquear la cola de sincronización

- **Estado General**: **Abierto** (Protocolo de anulación y persistencia de cola verificados; validación en 2 dispositivos concurrentes y UI normal de producto pendientes).
- **Reconciliación de Criterios**:
  1. *Definir la corrección/anulación explícita respetando atomicidad e idempotencia; no descartar silenciosamente transacciones ni recortar saldos a cero*:
     - **Estado**: **Confirmado**.
     - **Evidencia**: RPC `cancelar_lote_abono` en migraciones 0013–0016 registra recibo atómico en `private.vaulto_sync_lote` con estado `cancelled`. En la prueba con desconexión y reintento (`docs/validaciones/2026-10-30/issue24-25-http-response-loss.json`), el reintento devolvió `{ status: 'cancelled', protocol: 1 }`, conservando la deuda en 100.00 COP con un único pago de 60.00 COP y saldo de 40.00 COP (`docs/validaciones/2026-10-30/issue24-response-loss-ledger.json`). No hubo descarte silencioso ni alteración indebida de saldos.
  2. *Presentar estado y acción recuperable al usuario conservando el historial necesario*:
     - **Estado**: **Confirmado en Fixture Dev-Only / Pendiente en UI Normal de Producto**.
     - **Evidencia**: Verificado en la pantalla de prueba nativa `qa-sync-recovery` (`docs/validaciones/2026-10-31/issue25-native-reconnect-same-process.json`), registrando los eventos `requested-by-user`, `requested` y `decision: cancelled`. No obstante, en la aplicación final empaquetada, la UI normal no pudo presentarse debido al bloqueo de inicio/ANR (`docs/validaciones/2026-10-31/native-product-startup.json`).
  3. *Reconciliar el lote rechazado y demostrar que una operación válida posterior puede sincronizarse sin duplicar pagos*:
     - **Estado**: **Confirmado (en 1 dispositivo Android)**.
     - **Evidencia**: En el fixture nativo con el SDK real de PowerSync (`docs/validaciones/2026-10-31/issue25-native-reconnect-same-process.json` y `docs/validaciones/2026-10-31/issue25-native-owner-a-resume.json`), tras marcarse la anulación solicitada, la cola local `outbox` se redujo de 2 a 0. La base remota confirmó exactamente 1 pago de 60.00 COP y saldo 40.00 COP; el registro de recibos confirmó 2 lotes en estado `cancelled` sin duplicidad de abonos (`docs/validaciones/2026-10-31/issue25-native-ledger.json`).
  4. *Cubrir reinicio, cambio de cuenta, reintento y pérdida de respuesta; conservar IDs y metadatos PowerSync*:
     - **Estado**: **Confirmado**.
     - **Evidencia**:
       - Pérdida de socket simulada y reintento: `docs/validaciones/2026-10-30/issue24-25-http-response-loss.json`.
       - Caída y reconexión de puente de red en el mismo proceso: `docs/validaciones/2026-10-31/issue25-native-reconnect-same-process.json`.
       - Intento de apertura por cuenta B: rechazado con `propietario-distinto`, `opened: false`, `uploaded: false` (`docs/validaciones/2026-10-31/issue25-native-owner-b.json`).
       - Reanudación por cuenta A: `clientId` persistido, `queueHash` coincidente, resultado `passed` (`docs/validaciones/2026-10-31/issue25-native-owner-a-resume.json`).
  5. *Verificar el escenario en development builds con dos dispositivos y datos sintéticos*:
     - **Estado**: **Pendiente**.
     - **Evidencia / Limitación**: Se dispone de **1 solo emulador Android** activo (`emulator-5554`). La prueba se ejecutó alternando secuencialmente usuarios en el mismo AVD. No se ha realizado la prueba con 2 dispositivos físicos/emuladores simultáneos en red.
  6. *Causa del reintento tardío tras reconexión*:
     - **Estado**: **Desconocido**.
     - **Evidencia**: El harness unitario (`reactivacionSubida.test.ts`) descartó defectos en la máquina de estados del SDK abstracto. En el emulador nativo la reconexión procesó la cola en ~18 segundos tras restablecer el puente; sin embargo, las condiciones exactas del retraso reportado originalmente en el producto empaquetado no han sido aisladas.

---

### Issue #24: Revisar y desplegar el protocolo de sincronización atómica v1

- **Estado General**: **Abierto** (Backend auditado y validado en modo solo lectura; PR #37 pendiente de revisión por lmilo y restricción de publicación SQL pendiente de autorización).
- **Reconciliación de Criterios**:
  1. *Abrir y revisar PR pequeño contra feat/edav-sync-cifrado; coordinar con lmilo porque afecta la subida de las ocho tablas*:
     - **Estado**: **Pendiente**.
     - **Evidencia**: PR #37 fue abierto por edav desde la rama `orchestration/issue-26` hacia `main` (commit head actual `b721bab4b4443fdc89a31d6d9f6dbdcb68d9c6c3`, anteriormente `a914e2d`), pero la revisión conjunta y coordinación técnica con lmilo está pendiente. Por directiva de AGENTS.md, QA no contacta a colaboradores externos.
  2. *Verificar CI del SHA exacto*:
     - **Estado**: **Confirmado**.
     - **Evidencia**: GitHub Actions en ejecución 41192959696 (duración 41 s) aprobó la totalidad de las 230 pruebas (79 shared + 151 app), `typecheck` y `lint` para el SHA actual `b721bab4b4443fdc89a31d6d9f6dbdcb68d9c6c3` (la ejecución histórica previa 41192681667 sobre `a914e2d` también resultó aprobada en 46 s).
  3. *Inspeccionar en solo lectura el destino remoto, migraciones aplicadas, grants y exposición del esquema private*:
     - **Estado**: **Confirmado (Modo Solo Lectura)**.
     - **Evidencia**:
       - `docs/validaciones/2026-10-30/issue24-backend-readonly-1793421007115.json`: destino Supabase `pqxvttkyevbkfdhmcmxu` cuenta con migraciones 0001–0016; 8 tablas del dominio con RLS activo (`guarded_domain_tables: 8`, `domain_tables_without_rls: 0`); 0 concesiones de borrado físico (`physical_delete_grants: 0`); RPCs `aplicar_lote_sync` y `cancelar_lote_abono` restringidas a rol `authenticated` (bloqueadas para `anon`).
       - `docs/validaciones/2026-10-30/issue24-private-exposure.json`: consulta HTTP a PostgREST solicitando perfil privado devolvió HTTP 406 (`PGRST106`), comprobando que el esquema `private` no está expuesto.
       - `docs/validaciones/2026-10-30/issue24-powersync-status.json` y `issue24-powersync-config.json`: replicación activa sin errores para las 8 tablas, con hash SHA-256 de reglas remoto idéntico al archivo local `powersync/sync-config.yaml` (`4bd50a03b6bc6edf09402608b0c4ae64b9a0b3d8e509220aa6b0b99399c8f8b4`).
  4. *Preparar y autorizar el despliegue coordinado de backend y clientes: clientes nuevos requieren RPC y clientes antiguos dejan de poder escribir directamente tras 0012*:
     - **Estado**: **Confirmado rechazo a cliente antiguo / Pendiente despliegue de publicación**.
     - **Evidencia**:
       - Rechazo de cliente anterior: comprobado en `docs/validaciones/2026-10-30/issue24-old-client-verified.json`. Una petición de escritura directa sin protocolo atómico fue rechazada por el statement trigger con HTTP 400 y SQLSTATE `23514`, insertando 0 filas.
       - Restricción de publicación PostgreSQL: La propuesta de acotar la publicación `powersync` (definida como `FOR ALL TABLES` en la migración histórica 0003) exclusivamente a las 8 tablas de dominio permanece como **Propuesto** y no ha sido autorizada ni desplegada.
  5. *Aplicar únicamente los cambios aprobados y verificar RPC mediante PostgREST, RLS, replicación PowerSync e idempotencia*:
     - **Estado**: **Confirmado**.
     - **Evidencia**: Replay idempotente validado mediante proxy de desconexión en `docs/validaciones/2026-10-30/issue24-25-http-response-loss.json` (respuesta `already_applied` al reenviar lote tras pérdida de socket, 1 fila persistida, 0 duplicados).
  6. *Validar concurrencia 60+60 y 40+60 sobre principal 100 con datos sintéticos; sin duplicados al reintentar*:
     - **Estado**: **Confirmado en Backend / Pendiente en 2 Dispositivos Físicos Simultáneos**.
     - **Evidencia**: pgTAP histórico y simulación HTTP de pérdida de respuesta validaron la ausencia de duplicados y la conservación de saldos. La concurrencia física simultánea entre dos dispositivos móviles continúa pendiente.

---

### Issue #21: Implementa llave SQLCipher y migración segura de bases locales

- **Estado General**: **Abierto** (Replay nativo comprobado en 1 dispositivo; integración en flujo de arranque del producto final bloqueada por ANR).
- **Reconciliación de Criterios**:
  1. *Generar una llave fuerte por usuario y guardarla en SecureStore; nunca imprimirla, versionarla ni almacenarla en .env*:
     - **Estado**: **Confirmado**.
     - **Evidencia**: `app/src/lib/db/databaseKeys.ts` genera llaves aleatorias de 32 bytes con `getRandomBytesAsync(32)` y las almacena en `expo-secure-store`. No se imprimen ni se versionan. La variable ficticia `SQLCIPHER_DEV_KEY` fue excluida del código activo.
  2. *Detectar y migrar de forma segura las bases existentes, conservando registros y la cola de escrituras pendientes; validar la copia antes de sustituir archivos*:
     - **Estado**: **Confirmado en Android (1 dispositivo)**.
     - **Evidencia**:
       - Creación y exportación de cola: `docs/validaciones/2026-10-31/issue21-native-create.json` (`queueEntries: 2`, `queueHash: e2e4ec1881c5`, `preservedQueue: true`, `preservedClient: true`, `sourcePreserved: true`). Las bases originales en texto plano se mantuvieron intactas sin sustitución destructiva.
       - Reinicio forzado verificado: `docs/validaciones/2026-10-31/issue21-process-restart.json` (cambio de PID 3336 a 3924 tras `force-stop`).
       - Drenado remoto y reanudación: `docs/validaciones/2026-10-31/issue21-native-resume.json` (SDK PowerSync drenó 2 operaciones, 1 llamada de subida, 1 transacción completada, lote `cece8db4-dae0-49d9-8b56-1fd5231fa47d:1:2`).
       - Recibo en ledger remoto: `docs/validaciones/2026-10-31/issue21-native-ledger.json` (1 recibo `applied`).
  3. *Mantener aislamiento entre cuentas y funcionamiento tras reiniciar, cerrar sesión y volver a entrar*:
     - **Estado**: **Confirmado en Android**.
     - **Evidencia**: Aislamiento validado en `emulator-5554` con bases de datos independientes por usuario (`vaulto.<userId>.sqlite`) en `docs/qa/issue25-24-21-ejecucion.md`. El intento de apertura de base por un usuario distinto fue bloqueado en `docs/validaciones/2026-10-31/issue25-native-owner-b.json` (`propietario-distinto`).
  4. *Probar en development builds Android/iOS que el archivo no se abre sin la llave correcta y que el flujo recupera errores sin borrar información*:
     - **Estado**: **Confirmado en Android / Excluido en iOS**.
     - **Evidencia**: En Android, el intento de apertura sin la clave correspondiente se bloquea preservando el archivo original. iOS queda fuera de alcance.
  5. *Documentar y solicitar autorización explícita para cualquier operación destructiva sobre archivos existentes*:
     - **Estado**: **Confirmado**.
     - **Evidencia**: Las bases en texto plano originales se preservan íntegramente (`sourcePreserved: true`). No se ha autorizado ni ejecutado borrado de archivos locales.
  6. *Reenvío exactamente una vez de una transacción pendiente tras migrar y reiniciar (#6)*:
     - **Estado**: **Confirmado en Android (1 dispositivo)**.
     - **Evidencia**: `issue21-native-resume.json` y `issue21-native-ledger.json` registran exactamente 1 llamada de subida y 1 recibo `applied` para el lote migrado.

---

### Issue #18: Alinear docs del spine al modelo canónico

- **Estado General**: **Abierto** (Documentación técnica y análisis completados; revisión compartida con lmilo pendiente).
- **Reconciliación de Criterios**:
  1. *Actualizar ARQUITECTURA.md §1 y supabase/policies/README.md: RLS por pivot `espacio_miembro` y `espacio_id` NOT NULL (salvo `espacio`), reemplazando la versión por `user_id` suelto*:
     - **Estado**: **Confirmado en documentación**.
     - **Evidencia**: Commit `8f68b6f572ba0e28fba49cc90be5f7a3e932da5b` en PR #37 actualizó `ARQUITECTURA.md` y `supabase/policies/README.md`, reflejando la pertenencia por membresía, el trigger de sincronización atómica, llaves de 32 bytes y reglas de PowerSync.
  2. *Revisar e integrar documentación de PR #22 y rama atómica (#23, #24)*:
     - **Estado**: **Confirmado**.
     - **Evidencia**: Integrado en la rama `orchestration/issue-26` (PR #37). DEV revisó el diff en `docs/qa/issue18-actualizacion.md` contrastando el código contra la documentación.
  3. *Reconciliar checklists/rutas antiguas del plan, README y runbooks con lo realmente implementado, sin presentar pruebas pendientes como ejecutadas*:
     - **Estado**: **Confirmado**.
     - **Evidencia**: El coordinador corrigió los hallazgos de DEV (unificación de `PUBLISHABLE_KEY` sobre `ANON_KEY`, eliminación de variable ficticia de cifrado y aclaración de que las casillas del plan histórico no se marcan falsamente como completadas).
  4. *Confirmar coordinación con lmilo en la revisión compartida*:
     - **Estado**: **Pendiente**.
     - **Evidencia / Limitación**: La revisión compartida con lmilo no se ha efectuado. No se han remitido mensajes a canales externos.

---

## 3. Matriz de Diferenciación de Pruebas: CI / Unitarias frente a Nativas / Dispositivo

| Categoría de Prueba | Herramienta y Entorno | Alcance Realmente Acreditado | Lo que NO Acredita (Límites) |
| :--- | :--- | :--- | :--- |
| **CI / Pruebas Unitarias** | GitHub Actions (run actual 41192959696 sobre SHA `b721bab`, histórico 41192681667), Vitest (`230 pruebas: 79 shared + 151 app`), `tsc`, ESLint | Tipos estáticos, reglas de formato, dominio puro (cálculos de deudas y saldos), helpers puros (`qaStorageRemote`, `qaSyncRecovery`), y máquina de estados abstracta de reintentos (`reactivacionSubida.test.ts`). | No valida el runtime nativo de SQLite, SQLCipher compilado (`libop-sqlite.so`), PowerSync nativo (`libpowersync.so`), `expo-secure-store` en hardware ni caídas reales de radio móvil. |
| **Backend / HTTP Remoto** | PostgREST y RPCs en Supabase `pqxvttkyevbkfdhmcmxu` mediante proxy local con intercepción socket-drop (`test-drop-proxy.mjs`) | Idempotencia en servidor de `aplicar_lote_sync` y `cancelar_lote_abono`, generación de recibos en `private.vaulto_sync_lote`, restricción de permisos para rol `anon`, y bloqueo de clientes anteriores con SQLSTATE 23514. | No acredita la experiencia en dispositivo móvil, el ciclo de vida de la aplicación Android ni la recuperación ante desconexiones físicas del sistema operativo. |
| **Nativo Dev-Only (1 AVD)** | `emulator-5554` (`VaultoQA1`), dev-client cargando rutas aisladas `/qa-storage` y `/qa-sync-recovery`, proxy Metro loopback | Exportación a base cifrada SQLCipher en disco Android, preservación de cola y `clientId`, nuevo proceso tras `force-stop`, reconexión y drenado con SDK PowerSync real, y aislamiento por usuario. | Limitado exclusivamente a rutas de desarrollo con datos sintéticos. Ejecutado en exactamente **1 emulador Android** (sin concurrencia real de 2 dispositivos). No valida la interfaz del producto. |
| **Build de Producto EAS** | APK de desarrollo EAS (`c43c9c15-5167-4ae3-8ecf-7d878efefdf8`), instalado con firma en `emulator-5554` | Descarga de binario compilado e instalación con reemplazo de paquete (`adb install -r`). | **No Verificado / Fallido**: El proceso no supera la inicialización nativa y termina en ANR (`native-product-startup.json`). El dashboard del producto no se renderiza. |

---

## 4. Registro de Comandos y Evidencias Exactas

| Comando / Verificación | Parámetros / Entrada | Resultado Exacto Registrado | Ruta de Artefacto / Fuente |
| :--- | :--- | :--- | :--- |
| `adb devices` | N/A (solo lectura) | `emulator-5554 device` | Inspección directa en sesión de trabajo |
| `gh pr view 37` | `--json statusCheckRollup` | CI exitoso en run 41192959696 (41 s, SHA `b721bab`; histórico run 41192681667, 46 s, SHA `a914e2d`) | GitHub Actions / PR #37 |
| Inspección RLS y migraciones (Supabase CLI) | Destino `pqxvttkyevbkfdhmcmxu` | Migraciones 0001–0016; 8 tablas con RLS; 0 grants de borrado físico; RPC solo authenticated | `docs/validaciones/2026-10-30/issue24-backend-readonly-1793421007115.json` |
| `powersync fetch config` / `status` | Comparación SHA-256 | Hash `4bd50a03...` idéntico a `powersync/sync-config.yaml`; réplica inicial completada sin errores | `docs/validaciones/2026-10-30/issue24-powersync-config.json`, `issue24-powersync-status.json` |
| PostgREST esquema privado | `Accept-Profile: private` | HTTP 406 (`PGRST106`), `privateExposed: false` | `docs/validaciones/2026-10-30/issue24-private-exposure.json` |
| PostgREST cliente directo sin RPC | `POST /rest/v1/categoria` (token válido) | HTTP 400, SQLSTATE `23514`, 0 filas insertadas | `docs/validaciones/2026-10-30/issue24-old-client-verified.json` |
| Replay HTTP con pérdida de respuesta | `POST /rest/v1/rpc/aplicar_lote_sync` | Reintento devuelve `already_applied`, 1 sola fila en categoría | `docs/validaciones/2026-10-30/issue24-25-http-response-loss.json` |
| Cancelación HTTP con pérdida de respuesta | `POST /rest/v1/rpc/cancelar_lote_abono` | Reintento devuelve `cancelled`, saldo 40 COP, 0 pagos adicionales | `docs/validaciones/2026-10-30/issue24-25-http-response-loss.json`, `issue24-response-loss-ledger.json` |
| Fixture nativo `remote-create` | Deep link `/qa-storage?mode=remote-create` | Exportación a SQLCipher completada, 2 entradas en cola preservadas, fuente intacta | `docs/validaciones/2026-10-31/issue21-native-create.json` |
| Detención forzada de app | `adb shell am force-stop com.vaulto.app` | PID anterior 3336 terminado; nuevo proceso verificado con PID 3924 | `docs/validaciones/2026-10-31/issue21-process-restart.json` |
| Fixture nativo `remote-resume` | Deep link `/qa-storage?mode=remote-resume` | SDK PowerSync drena 2 operaciones, 1 transacción completada, lote `cece8db4-...:1:2` | `docs/validaciones/2026-10-31/issue21-native-resume.json` |
| Verificación SELECT de lote migrado | `SELECT FROM private.vaulto_sync_lote` | 1 recibo `applied` para el lote migrado | `docs/validaciones/2026-10-31/issue21-native-ledger.json` |
| Caída y reconexión en mismo proceso | Fixture `/qa-sync-recovery`, detención de puente | SDK reconectó, outbox=0, recibo `cancelled`, 1 pago 60 COP, saldo 40 COP | `docs/validaciones/2026-10-31/issue25-native-reconnect-same-process.json` |
| Intento de apertura por usuario B | Fixture `/qa-sync-recovery` de A con sesión B | Rechazado con `propietario-distinto`, `opened: false`, `uploaded: false` | `docs/validaciones/2026-10-31/issue25-native-owner-b.json` |
| Reanudación por usuario A | Fixture `/qa-sync-recovery` reabierto por A | Cola persistida, outbox=0, saldo 40 COP, resultado `passed` | `docs/validaciones/2026-10-31/issue25-native-owner-a-resume.json` |
| Verificación SELECT recibos cancelados | `SELECT FROM private.vaulto_sync_lote` | Recibos `cancelled` para lotes `b2957f76...` y `7446c2fd...` | `docs/validaciones/2026-10-31/issue25-native-ledger.json` |
| Lanzamiento APK producto EAS | Intent de inicio hacia `MainActivity` | `START TIMEOUT` (PIDs 9070, 9174) y `ANR` (PID 9282). UI no renderizada | `docs/validaciones/2026-10-31/native-product-startup.json` |

---

## 5. Prerrequisitos Humanos y de Infraestructura Identificados

1. **Prerrequisitos Humanos (Bloqueos de Aprobación y Coordinación)**:
   - **Revisión formal de lmilo**: Imprescindible para avanzar en la integración de PR #37 y en el cierre de los Issues #18 y #24. La coordinación con lmilo está pendiente y fuera del alcance directo de QA.
   - **Autorización de migración SQL para publicación PowerSync**: La restricción de `powersync FOR ALL TABLES` hacia las tablas específicas del dominio requiere revisión de impacto y autorización administrativa.
   - **Autorización para depuración de archivos legacy**: Las copias de bases SQLite sin cifrar se mantienen en disco local y su eliminación requiere aprobación expresa.

2. **Prerrequisitos de Infraestructura y Dispositivos**:
   - **Disponibilidad de un segundo dispositivo Android**: Ejecutar la prueba de colisión concurrente con dos dispositivos simultáneos requiere conectar un segundo teléfono o aprovisionar memoria RAM suficiente en el host Windows (> 3 GB libres) para iniciar un segundo AVD sin provocar OOM.
   - **Investigación y resolución del ANR de inicio**: Resolver la falla de arranque nativo en el APK antes de poder certificar la experiencia de usuario y el dashboard en producción.

---

## 6. Mínimo Siguiente Paso Seguro de Validación (Minimum Safe Next Validation)

1. **Para Issue #25**:
   - Diagnosticar el fallo de arranque del APK mediante inspección de símbolos de React Native / Hermes y ciclo del Splash Screen en Android Logcat, sin modificar código de producción a ciegas.
   - Una vez levantado el build de producto, incorporar un segundo emulador o dispositivo físico para ejecutar la prueba de colisión 60+60 de forma concurrente real.
2. **Para Issue #24**:
   - Solicitar a través del coordinador la revisión técnica de lmilo sobre PR #37.
   - Evaluar con el equipo la necesidad de aplicar la migración que acota la publicación PostgreSQL antes del paso a producción.
3. **Para Issue #21**:
   - Comprobar que el flujo ordinario de inicio de sesión abra la base cifrada de forma transparente tras superar el ANR de arranque.
   - Mantener las bases en texto plano preservadas hasta orden de limpieza.
4. **Para Issue #18**:
   - Presentar a lmilo el informe de alineación documental contenido en PR #37 para su aprobación final.
