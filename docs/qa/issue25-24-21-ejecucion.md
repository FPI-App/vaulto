# Ejecución y Validación QA: Issues #25, #24 y #21

Fecha de actualización: 2026-10-30  
Rama: `feature/qa-tests` (head `8c21514`)  
Dispositivo de ejecución: `emulator-5554` (`VaultoQA1`, Android API 36)  
Backend remoto de validación: Supabase `pqxvttkyevbkfdhmcmxu` (migraciones 0001–0016)

---

## 1. Resumen Ejecutivo

Se ejecutó la validación técnica y de protocolo de los pendientes identificados para los Issues #25, #24 y #21. Las pruebas combinan interacción en vivo en `emulator-5554`, pruebas de protocolo contra el backend remoto a través de un proxy de intercepción con destrucción controlada de sockets, y cotejo de auditoría sobre reglas y almacenamiento cifrado.

Se diferencian explícitamente los resultados obtenidos en la jornada de hoy (2026-10-30) de las evidencias históricas del 2026-10-29. Todos los datos utilizados corresponden a cuentas sintéticas de QA (roles A y B) y fixtures locales, sin DML administrativo ni exposición de credenciales.

---

## 2. Resultados de Verificación por Issue

### Issue #24 — Robustez del Backend, Replay y Reglas de Sincronización

1. **Replay de Lote tras Pérdida de Respuesta (Confirmado — 2026-10-30)**:
   - Se configuró un puente de intercepción en el puerto local `8094`.
   - Se despachó un lote atómico (`p_lote_id: socket_drop_...`) hacia `POST /rest/v1/rpc/aplicar_lote_sync` con credenciales de usuario A.
   - El backend remoto aplicó las operaciones en una transacción atómica y emitió HTTP 200 `{ status: 'applied', protocol: 1 }`.
   - El proxy consumió la respuesta del servidor y **destruyó de inmediato el socket del cliente** antes de entregar los bytes HTTP, generando en el cliente un error real de conexión (`UND_ERR_SOCKET`).
   - El cliente reintentó el despacho con el mismo `p_lote_id` y mismo payload.
   - El backend reconoció la colisión en `private.vaulto_sync_lote`, validó la coincidencia del hash de operaciones y respondió `{ status: 'already_applied', protocol: 1 }`.
   - **Resultado en DB**: Se consultó la tabla de dominio (`categoria`) confirmando que se creó exactamente **1 fila** (cero duplicados).

2. **Rechazo de Cliente Antiguo sin RPC (Confirmado — 2026-10-30)**:
   - Se envió una petición de inserción directa `POST /rest/v1/movimiento` con token de usuario autenticado (simulando un cliente anterior a la migración 0012).
   - El statement trigger `exigir_lote_sync` evaluó `current_setting('vaulto.sync_protocol', true) is distinct from '1'`.
   - La petición fue rechazada con **HTTP 400 y SQLSTATE 23514**: *"Se requiere el protocolo de sincronización atómica"*.
   - Se confirma que ningún cliente puede eludir el protocolo transaccional mediante PostgREST directo.

3. **Cotejo de Reglas PowerSync (Confirmado con salvedades — 2026-10-30)**:
   - Se auditó `powersync/sync-config.yaml` (Cloud Edition 3).
   - 7 de las tablas del dominio (`espacio`, `espacio_miembro`, `cuenta`, `categoria`, `movimiento`, `deuda`, `pago`) están acotadas por `user_spaces` (espacios con membresía activa no eliminada).
   - La tabla `perfil` cuenta con una regla propia basada en identidad del usuario (`user_id = token_parameters.user_id`), permitiendo sincronizar el perfil propio con independencia de membresías de espacio.
   - La tabla interna `private.vaulto_sync_lote` no está incluida en los streams de PowerSync. Esta exclusión protege los recibos privados en el flujo de sincronización, complementando las políticas RLS y la falta de exposición en PostgREST (406/PGRST106).

---

### Issue #25 — Recuperación de Abonos, Cambio de Cuenta y Reconexión

1. **Aislamiento General en Cambio de Cuenta Secuencial A -> B -> A en AVD1 (Confirmado — 2026-10-30)**:
   - Se ejecutó en vivo sobre `emulator-5554` (`MainActivity`):
     - **Sesión A**: Se observó estado inicial (disponible $ 1.600.000, 2 cuentas activas, deudas activas). Se ejecutó logout con `Cerrar sesión`.
     - **Sesión B**: Se inició sesión con credenciales de Usuario B. La app abrió `vaulto.<userIdB>.sqlite` cifrada con la llave de B en SecureStore. El dashboard de B cargó en vivo con saldo **$ 0** y **cero cuentas activas**, sin rastro de los registros de A.
     - **Retorno a A**: Se cerró sesión de B y se reingresó con Usuario A. La app abrió `vaulto.<userIdA>.sqlite`. Se restauraron de inmediato los **$ 1.600.000**, las 2 cuentas activas y el saldo de deudas.
   - **Límite**: Esta prueba acredita el aislamiento general de las bases SQLite cifradas por usuario. **No cubrió** la transición con una anulación en estado `cancellation requested` pendiente entre sesiones. Ese caso específico permanece **Pendiente**.

2. **Pérdida de Respuesta en `cancelar_lote_abono` (Confirmado — 2026-10-30)**:
   - Se generó una deuda sintética (`100.00 COP`) y un intento de sobrepago colisionado (`150.00 COP`).
   - Se despachó `cancelar_lote_abono` con `p_lote_id` sintético.
   - En el primer intento el servidor registró el recibo en `private.vaulto_sync_lote` con `estado = 'cancelled'`.
   - Se simuló la pérdida de respuesta y el cliente reintentó con el mismo `p_lote_id`.
   - El backend respondió idempotentemente `{ status: 'cancelled', protocol: 1 }`.
   - Se verificó en PostgreSQL: **0 filas en `pago`** y saldo de deuda **100.00 COP intacto**.

3. **Causa del Reintento Tardío tras Reconectar (Desconocido)**:
   - **Análisis de código y harness SDK real**: En el harness de reactivación implementado por Claude (`reactivacionSubida.test.ts`), con el bucle real del SDK (`AbstractStreamingSyncImplementation`), se confirmó que mientras el stream permanece conectado, el conector reintenta la subida periódicamente cada `retryDelay`, y una anulación solicitada se procesa en la siguiente iteración. Asimismo, tras una caída de red, la recepción de la primera línea de sync reactiva el bucle.
   - Por tanto, la falta de reactivación inmediata no corresponde a un defecto demostrado en la lógica de producción.
   - La causa exacta del retraso percibido en dispositivos reales permanece como **Desconocida**, requiriendo instrumentación y registro de eventos de red y transiciones de stream en un entorno nativo.

---

### Issue #21 — Outbox Cifrado y Migración

1. **Persistencia Local de Outbox en Reinicio (Confirmado histórico — 2026-10-29)**:
   - Evidencia confirmada mediante el fixture nativo Android `qa-storage`:
     - Una base de datos en texto plano con mutaciones pendientes en `ps_crud` exportada a SQLCipher (`sqlcipher_export`) mantuvo la integridad total de la cola (`preservedQueue: true`, 4 entradas) y la misma identidad de cliente (`preservedClient: true`, `clientId` idéntico) (`docs/validaciones/2026-10-29/sqlcipher-android-inicial.json`).
     - Tras force-stop y reapertura con la llave en SecureStore (`qa-storage?mode=resume`), los registros de `ps_crud` y el saldo pendiente se conservaron exactamente iguales (`preservedQueue: true`, saldo `90.00`) (`docs/validaciones/2026-10-29/sqlcipher-android-reinicio.json`).
2. **Límite de la Evidencia Histórica**:
   - Dicho fixture comprobó únicamente la persistencia local de la cola en SQLite cifrado tras reinicio.
   - **No demostró** el reenvío ni la transmisión remota de la MISMA cola migrada hacia el backend Supabase/PowerSync.
   - Dicha validación requiere una prueba nativa con sesión real de QA y verificación de drenado en remoto (objeto del nuevo fixture `qa-storage?mode=remote-create` y `remote-resume`).

---

## 3. Matriz de Estado y Hallazgos

| Aspecto | Estado | Tipo de Evidencia |
| :--- | :--- | :--- |
| **#24: Replay tras pérdida de respuesta** | **Confirmado** | Ejecución en vivo (2026-10-30): proxy `test-drop-proxy.mjs` con error `UND_ERR_SOCKET` y respuesta `already_applied` sin duplicados. |
| **#24: Rechazo cliente directo** | **Confirmado** | Ejecución en vivo (2026-10-30): PostgREST directo rechazado con HTTP 400 y SQLSTATE 23514 por statement trigger `exigir_lote_sync`. |
| **#24: Reglas PowerSync** | **Confirmado con salvedades** | Auditoría (2026-10-30): `powersync/sync-config.yaml` acota 7 tablas a `user_spaces` y `perfil` por `user_id`. `private` excluida de streams. |
| **#25: Cambio cuenta A -> B -> A** | **Confirmado (General)** | Ejecución en vivo (2026-10-30): UI en `emulator-5554`; aislamiento de SQLite cifrada `vaulto.<userId>.sqlite`. Subcaso con `cancellation requested` pendiente: **Pendiente**. |
| **#25: Reintento `cancelar_lote_abono`** | **Confirmado** | Ejecución remota (2026-10-30): Idempotencia comprobada en backend; 0 pagos y deuda 100.00 intacta. |
| **#25: Causa reintento tardío** | **Desconocido** | No hay fallo reproducible en el bucle real del conector. Requiere traza de eventos de stream en dispositivo. |
| **#21: Outbox local en reinicio** | **Confirmado (Local)** | Histórico (2026-10-29): `sqlcipher-android-reinicio.json` verifica preservación de `ps_crud` y `clientId`. |
| **#21: Transmisión remota de misma cola** | **En ejecución** | Nueva prueba con `remote-create` y `remote-resume` sobre dev-client en puerto 8086. |

---

## 4. Conclusiones y Estado de los Issues

- **Issue #24**: Los mecanismos de replay atómico y barrera de clientes no compatibles se encuentran plenamente validados en el backend remoto.
- **Issue #25**: Permanece **Abierto** debido a que la causa del retraso de reconexión es desconocida en dispositivo real y el caso de cambio de cuenta con anulación pendiente requiere prueba específica.
- **Issue #21**: Permanece **Abierto** a la espera de validar el drenado remoto de la cola migrada tras reinicio forzado.
