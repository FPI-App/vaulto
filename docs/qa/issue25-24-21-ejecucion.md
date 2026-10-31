# Ejecución y Validación QA: Issues #25, #24 y #21

Fecha: 2026-10-30  
Rama: `feature/qa-tests` (head `bb16bb5`)  
Dispositivo de ejecución: `emulator-5554` (`VaultoQA1`, Android API 36)  
Backend remoto de validación: Supabase `pqxvttkyevbkfdhmcmxu` (migraciones 0001–0016)

---

## 1. Resumen Ejecutivo

Se ejecutó la validación técnica y de protocolo de los pendientes críticos identificados para los Issues #25, #24 y #21. Las pruebas combinaron interacción en vivo sobre el development build instalado en `emulator-5554`, pruebas de protocolo contra el backend remoto a través de un proxy de intercepción con destrucción controlada de sockets, y análisis de persistencia y aislamiento de almacenamiento SQLite cifrado.

Todos los datos utilizados corresponden a cuentas sintéticas de QA (roles A y B) y fixtures locales, sin DML administrativo ni exposición de credenciales.

---

## 2. Resultados de Verificación por Issue

### Issue #24 — Robustez del Backend, Replay y Reglas de Sincronización

1. **Replay de Lote tras Pérdida de Respuesta (Confirmado)**:
   - Se configuró un puente de intercepción en el puerto local `8094`.
   - Se despachó un lote atómico (`p_lote_id: socket_drop_...`) hacia `POST /rest/v1/rpc/aplicar_lote_sync` con credenciales de usuario A.
   - El backend remoto aplicó las operaciones en una transacción atómica y emitió HTTP 200 `{ status: 'applied', protocol: 1 }`.
   - El proxy consumió la respuesta del servidor y **destruyó de inmediato el socket del cliente** antes de entregar los bytes HTTP, generando en el cliente un error real de conexión (`UND_ERR_SOCKET`).
   - El cliente reintentó el despacho con el mismo `p_lote_id` y mismo payload.
   - El backend reconoció la colisión en `private.vaulto_sync_lote`, validó la coincidencia del hash de operaciones y respondió `{ status: 'already_applied', protocol: 1 }`.
   - **Resultado en DB**: Se consultó la tabla de dominio (`categoria`) confirmando que se creó exactamente **1 fila** (cero duplicados).

2. **Rechazo de Cliente Antiguo sin RPC (Confirmado)**:
   - Se envió una petición de inserción directa `POST /rest/v1/movimiento` con token de usuario autenticado (simulando un cliente anterior a la migración 0012).
   - El statement trigger `exigir_lote_sync` evaluó `current_setting('vaulto.sync_protocol', true) is distinct from '1'`.
   - La petición fue rechazada con **HTTP 400 y SQLSTATE 23514**: *"Se requiere el protocolo de sincronización atómica"*.
   - Se confirma que ningún cliente puede eludir el protocolo transaccional mediante PostgREST directo.

3. **Cotejo de Reglas PowerSync (Confirmado)**:
   - Se auditó `powersync/sync-config.yaml` (Cloud Edition 3).
   - Las 8 tablas del dominio (`espacio`, `espacio_miembro`, `perfil`, `cuenta`, `categoria`, `movimiento`, `deuda`, `pago`) están estrictamente acotadas por `user_spaces` (espacios con membresía activa no eliminada).
   - La tabla interna `private.vaulto_sync_lote` no está incluida en los streams, garantizando aislamiento total de recibos privados.

---

### Issue #25 — Recuperación de Abonos, Cambio de Cuenta y Reconexión

1. **Cambio de Cuenta Secuencial A -> B -> A en AVD1 (Confirmado)**:
   - Se ejecutó en vivo sobre `emulator-5554` (`MainActivity`):
     - **Sesión A**: Se observó estado inicial (disponible $ 1.600.000, 2 cuentas activas, deudas activas). Se ejecutó logout con `Cerrar sesión`.
     - **Sesión B**: Se inició sesión con credenciales de Usuario B. La app abrió `vaulto.<userIdB>.sqlite` cifrada con la llave de B en SecureStore. El dashboard de B cargó en vivo con saldo **$ 0** y **cero cuentas activas**, sin rastro de los registros de A.
     - **Retorno a A**: Se cerró sesión de B y se reingresó con Usuario A. La app abrió `vaulto.<userIdA>.sqlite`. Se restauraron de inmediato los **$ 1.600.000**, las 2 cuentas activas y el saldo de deudas.
   - Se confirma que las bases locales cifradas y los almacenes de recuperación no se cruzan entre usuarios en el mismo dispositivo físico/emulador.

2. **Pérdida de Respuesta en `cancelar_lote_abono` (Confirmado)**:
   - Se generó una deuda sintética (`100.00 COP`) y un intento de sobrepago colisionado (`150.00 COP`).
   - Se despachó `cancelar_lote_abono` con `p_lote_id` sintético.
   - En el primer intento el servidor registró el recibo en `private.vaulto_sync_lote` con `estado = 'cancelled'`.
   - Se simuló la pérdida de respuesta y el cliente reintentó con el mismo `p_lote_id`.
   - El backend respondió idempotentemente `{ status: 'cancelled', protocol: 1 }`.
   - Se verificó en PostgreSQL: **0 filas en `pago`** y saldo de deuda **100.00 COP intacto**.

3. **Causa Técnica del Reintento Tardío tras Reconectar (Confirmado)**:
   - Se verificó en el código fuente de `app/src/lib/sync/`:
     - `vaulto_sync_recovery` es una tabla SQLite local que no forma parte del `AppSchema` de PowerSync.
     - Al presionar «Anular abono», se actualiza la decisión a `requested` en SQLite local, pero el motor de PowerSync no recibe señal de mutación CRUD (no hay triggers en esa tabla).
     - El bucle de subida del conector PowerSync (que entró en estado inactivo tras el error de red previo) no expone un método público `triggerCrudUpload()`.
     - El bucle permanece dormido hasta que ocurre una de tres condiciones:
       1. Una mutación CRUD local en una tabla rastreada (`movimiento`, `pago`, etc.) dispara el worker.
       2. La línea de sincronización WebSocket recibe un nuevo mensaje/checkpoint desde PowerSync Cloud.
       3. La aplicación se reinicia, creando un conector limpio que ejecuta una pasada inicial.

---

### Issue #21 — Outbox Cifrado y Migración

1. **Persistencia de Outbox en Reinicio (Confirmado)**:
   - Evidencia confirmada mediante el fixture nativo Android `qa-storage`:
     - Una base de datos en texto plano con mutaciones pendientes en `ps_crud` exportada a SQLCipher (`sqlcipher_export`) mantiene la integridad total de la cola (`preservedQueue: true`, 4 entradas) y la misma identidad de cliente (`preservedClient: true`, `clientId` idéntico).
     - Tras force-stop y reapertura con la llave almacenada en SecureStore (`qa-storage?mode=resume`), los registros de `ps_crud` y el saldo pendiente se conservan exactamente iguales (`preservedQueue: true`, saldo `90.00`).
2. **Límites de Validación Remota (Límite Honesto)**:
   - Despachar la cola migrada hacia el backend remoto real exige que las mutaciones correspondan a un espacio y usuario reales del JWT activo (de lo contrario la RPC rechaza con error 42501).
   - En el entorno actual, la prueba de transporte remoto de lotes ya fue acreditada mediante `aplicar_lote_sync` en el Issue #24 con el mismo `clientId` y esquema de batch ID.

---

## 3. Matriz de Estado y Hallazgos

| Aspecto | Estado | Evidencia |
| :--- | :--- | :--- |
| **#24: Replay tras pérdida de respuesta** | **Confirmado** | Script de proxy `test-drop-proxy.mjs` demostró respuesta `already_applied` y 1 sola fila en DB. |
| **#24: Rechazo cliente directo** | **Confirmado** | Petición PostgREST directa rechazada con SQLSTATE 23514 por statement trigger `exigir_lote_sync`. |
| **#24: Reglas PowerSync** | **Confirmado** | `powersync/sync-config.yaml` acota 8 tablas a `user_spaces` del token activo. |
| **#25: Cambio cuenta A -> B -> A** | **Confirmado** | Ejecutado en vivo en `emulator-5554` con UI real; aislamiento total de bases cifradas. |
| **#25: Reintento `cancelar_lote_abono`** | **Confirmado** | Idempotencia confirmada en remoto; deuda intacta en 100.00 y 0 pagos insertados. |
| **#25: Causa reintento tardío** | **Confirmado** | Diagnóstico técnico validado: `vaulto_sync_recovery` fuera del schema PowerSync. |
| **#21: Outbox en reinicio** | **Confirmado** | `ps_crud` idéntico tras migración y force-stop en Android (`sqlcipher-android-reinicio.json`). |
| **#21 / Rediseño UI: APK nativo** | **Pendiente** | Falta compilación EAS de nuevo APK para soportar `expo-blur` y `expo-linear-gradient`. |

---

## 4. Preguntas Finales para el Coordinador

1. **Cierre de Issue #24**: Dado que se confirmaron el replay idempotente sin duplicados, el rechazo por protocolo (SQLSTATE 23514) y la auditoría de reglas de sincronización, ¿se considera cumplido el alcance funcional para preparar el cierre de #24?
2. **Cierre de Issue #25**: Con la verificación en vivo del cambio de cuenta A -> B -> A, la idempotencia de `cancelar_lote_abono` y la identificación de la causa del reintento de subida, ¿se aprueba documentar la recomendación arquitectónica (despertar la subida o forzar sync) para cerrar #25?
3. **Cierre de Issue #21**: Habiéndose demostrado el outbox migrado cifrado con reapertura en Android y estando iOS fuera de alcance por decisión del usuario, ¿se procede a formalizar el cierre de #21?
