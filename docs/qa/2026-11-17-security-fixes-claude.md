# Correcciones de candidatos de seguridad — Claude (2026-11-17)

Responde a `docs/qa/2026-11-17-security-fixes-task.md`. Distingue **Confirmado** (verificado en fuente o con prueba ejecutada), **Supuesto**, **Desconocido** y **Propuesto**. No se imprimieron secretos ni se leyeron archivos `.env`/credenciales.

## 1. Skill instalada

- **Confirmado.** Proveedor `https://github.com/cloudflare/security-audit-skill`, ruta `skills/security-audit`, revisión `c1c8a8c1471069fb0e188eeaff69b8e8db6564a8` (clon en el scratchpad de la sesión, `git checkout` de esa revisión; `git rev-parse HEAD` coincide).
- **Método:** copia de los 20 archivos de `skills/security-audit` a `C:\Users\Emman\.claude\skills\security-audit\` (directorio nuevo; ruta de skills de usuario de Claude Code; no existía, nada se sobrescribió). No se ejecutó ningún instalador ni se instalaron dependencias.
- **Comprobación de contenido:** `sha256sum` de los 20 archivos idéntico entre (a) el proveedor en esa revisión, (b) la copia de QA en `C:\Users\Emman\.gemini\config\skills\security-audit` y (c) la instalación de Claude. La skill apareció en la lista de skills de la sesión. Se leyó `SKILL.md` (modo guía: revisión enfocada, no auditoría completa de seis fases).

## 2. Baseline

- Rama `orchestration/issue-26`, HEAD inicial `c49c0ed46eb257777206da5ebb6e2dd1557f9955`, árbol sucio. Cambios previos conservados sin tocar: `AGENT_BOARD.md`, `app/package.json`, `pnpm-lock.yaml`, `app.json`, `app/src/lib/sync/db.test.ts` (5 casos del coordinador, no es de este cambio) y todos los informes/artefactos de `docs/`. Sin checkout, rebase, merge, reset, clean, push, commit ni migraciones.
- `run-2` de QA se usó solo como análisis estático parcial (metadata `incomplete`); no se acepta como auditoría integral ni sus severidades como hechos.

## 3. Observación refutada: `in-memory-plaintext-token-storage-web`

**Refutada.** `app/src/lib/supabase.ts` usa `storage: Platform.OS === 'web' ? undefined : ExpoSecureStoreAdapter`; no existe `memStorage`. Con `storage: undefined` supabase-js usa el almacenamiento por defecto del navegador (`localStorage`), no memoria. No se implementó BFF ni se cambió la persistencia web. (Que `localStorage` sea apropiado para producción web no se evaluó; `db.web.ts` ya limita la web a desarrollo con `__DEV__`.)

## 4. Candidato A — tokens de sesión en deep links

### Validación independiente

- **Confirmado (fuente).** `parseAuthCallback` fusiona query y fragmento y devolvía `{type:'session'}` con `access_token`/`refresh_token`; `AuthProvider` los pasaba a `supabase.auth.setSession`. Entrada: cualquier app/enlace que abra `vaulto://auth/callback#access_token=…&refresh_token=…`. Control previsto: ninguno (el cliente ya usa `flowType: 'pkce'`, pero `setSession` no pasa por PKCE). Efecto: el dispositivo queda con la sesión de la cuenta que eligió quien envió el enlace (fijación de sesión); con un sync offline-first, lo que la persona escriba después se guardaría y subiría en la cuenta ajena. Sin dispositivo no se reprodujo la apertura real del enlace en Android/iOS (**Supuesto:** el SO entrega el enlace a la app; iOS excluido, Android aplazado).
- **PKCE (código) — sí está ligado.** En `@supabase/auth-js` 2.108.2 (`GoTrueClient.ts`, `_exchangeCodeForSession`, ~l.1934-1982) el intercambio exige el `code_verifier` guardado localmente (`AuthPKCECodeVerifierMissingError` si falta) y lo envía con el código; un código emitido para otro verifier falla en el servidor. Por eso un código de otro flujo no produce sesión. Matiz **Confirmado**: el verifier se elimina también cuando el intercambio falla (l.1962 y 1982), de modo que un enlace con código falso mientras hay un flujo pendiente consume el verifier y obliga a pedir otro correo (molestia, no acceso).
- **OTP (`token_hash` + `verifyOtp`) — NO estaba ligado.** `verifyOtp` (l.2372) solo hace `POST /verify` y guarda la sesión resultante; no usa estado local. **Confirmado (fuente):** un `token_hash` obtenido por un tercero con su propio correo (si la plantilla de Auth lo emite) iniciaba la sesión de ese tercero en el dispositivo. **Desconocido:** si las plantillas remotas de Supabase usan `{{ .TokenHash }}` o `{{ .ConfirmationURL }}` (no están en el repo; el diagnóstico de 2026-10-27 dice que el callback admite `token_hash`). La vía se trató como equivalente y se cerró.
- No se impuso un `state` propio: Supabase no lo emite ni lo devuelve en este flujo, y no se inventó. La vinculación usa lo que sí existe: el verifier PKCE y el correo que la persona escribió en este dispositivo.

### Cambios

- `parseAuthCallback.ts`: se elimina la rama `session`; cualquier `access_token`/`refresh_token` (query o fragmento, solos o junto a `code`/`token_hash`) devuelve `error`; `code` + `token_hash` a la vez es ambiguo → `error`; `type=recovery` solo cuenta con `code`.
- `pendingAuthFlows.ts` (nuevo): registro persistente (SecureStore en nativo; memoria en web) de solicitudes de registro/recuperación hechas en este dispositivo (correo normalizado, tipo, 24 h, máx. 5). `AuthProvider` lo registra antes de `signUp`/`resetPasswordForEmail` y lo descarta si Auth devuelve error.
- `handleAuthCallback.ts` (nuevo, lógica pura inyectable): sin solicitud vigente no se contacta a Auth. Código PKCE → `exchangeCodeForSession` en el cliente principal y comprobación de que el correo de la sesión coincide con una solicitud (si no, `signOut({scope:'local'})`). OTP → `verifyOtp` en un cliente **aislado sin persistencia** (`createIsolatedAuthClient` en `supabase.ts`); solo si el correo y el tipo coinciden con una solicitud se pasa la sesión verificada al cliente principal con `setSession` (tokens obtenidos por la app, no de la URL). La sesión de una cuenta ajena nunca llega al cliente principal. El tipo de recuperación sale de la solicitud local, no del parámetro `type` de la URL.
- `AuthProvider.tsx`: delega en `handleAuthCallback`; mensaje específico para enlaces no solicitados.

### Pruebas (ejecutadas)

`parseAuthCallback.test.ts` (13) y `handleAuthCallback.test.ts` (17, nuevo): tokens en fragmento/query/cada token suelto/junto a código o `token_hash`; callback ambiguo; `token_hash` con tipo no admitido; callback no solicitado (OTP y PKCE: no se llama a Auth); `token_hash` de otra cuenta con solicitud pendiente (no toca el cliente principal); tipo recovery vs signup; solicitud caducada; código PKCE con cuenta distinta; fallo de Auth sin consumir la solicitud; recorridos legítimos (registro y recuperación, OTP y PKCE, reinicio con el mismo almacenamiento, `type=recovery` forzado en la URL).

### Cambio de comportamiento y límites

- Un enlace de confirmación/recuperación solo se acepta en el dispositivo que lo solicitó (o tras reinstalar, si se conserva SecureStore). El flujo PKCE ya tenía esa limitación; **para `token_hash` es un cambio**: antes funcionaba abriendo el correo en otro dispositivo con la app. Trade-off consciente.
- Los enlaces antiguos con tokens en el fragmento ya emitidos dejan de funcionar (mensaje de enlace vencido/no solicitado).
- Si no hay solicitud local (p. ej. se borró el almacenamiento seguro) la persona debe pedir un enlace nuevo.
- No se verificó en dispositivo ni contra un Auth real; `AuthProvider.tsx` (React) no tiene prueba automatizada: la lógica se extrajo a módulos probados.

## 5. Candidato B — conflicto de username y cola bloqueada

### Validación

- **Confirmado (fuente).** `perfil_username_unico unique (username)` en `supabase/migrations/0001_init.sql` (única definición en migraciones 0001–0016). `comprobarUsername` solo mira el SQLite local. `aplicar_lote_sync` (0015) es un RPC `security invoker`: el `INSERT` en `private.vaulto_sync_lote` y las operaciones van en la misma transacción, así que un 23505 revierte **todo** el lote (en onboarding: espacio, membresía y perfil) y no deja identidad registrada. `SupabaseConnector` clasificaba 23505 como `retry` y `SyncRecoveryStore` solo registra lotes de abono (23514). La cola FIFO de PowerSync no avanza hasta `complete()`, así que todo lo posterior (cuentas, movimientos…) queda sin subir.
- **Clasificación:** defecto de **disponibilidad/producto**, no violación de confidencialidad ni de integridad entre cuentas. La otra cuenta solo ejerce el derecho legítimo a un nombre único; no hay acceso a datos ajenos. Los datos permanecen íntegros en el dispositivo y en la cola (no hay pérdida irreversible), pero sin intervención la sincronización de esa cuenta queda detenida indefinidamente. Un tercero que adivine el nombre que alguien elegirá sin conexión puede provocarlo (efecto de la unicidad global, no de un fallo de control de acceso). **Supuesto:** que PostgREST reenvíe tal cual el mensaje de Postgres con el nombre de la restricción; el reconocimiento acepta también `Key (username)=` en `details`.

### Diseño elegido (sin SQL nuevo, sin ampliar protocolo)

El servidor no guarda el lote rechazado, así que el **mismo `batch_id`** puede enviarse con el username elegido. No se descarta/completa la transacción rechazada, no se toca PowerSync, no se falsifican recibos, no se usa `cancelar_lote_abono` y no se consulta `perfil` globalmente.

- `UsernameConflictStore.ts` (nuevo) + tabla local `vaulto_username_conflict` (creada en `SyncRecoveryStore.init()`, cifrada con la base): `blocked` → `chosen` → `applied`, con el contenido original del lote (se verifica que no cambió) y el nombre rechazado.
- `SupabaseConnector`: ante 23505 de `perfil_username_unico` registra el conflicto y lanza `SyncUploadError('username')` (mensaje nuevo, sin datos del servidor). Con conflicto `blocked` no reenvía ni deja pasar lotes posteriores. Con nombre elegido reenvía el mismo lote, mismo orden y datos, cambiando solo `username` de las operaciones de `perfil`; es determinista, por lo que un reintento tras respuesta perdida o reinicio es idempotente (`already_applied`). Si el elegido también está ocupado, vuelve a `blocked`. Otros 23505 siguen siendo `retry`.
- `resolverConflictoUsername` (`perfilRepo.ts`): en una transacción valida el formato (`normalizarUsername`, extraído de `normalizarDatosPerfil`), distingue el nombre rechazado y los locales ya ocupados, guarda la elección y actualiza `perfil.username` local (conserva el username canónico en minúsculas). El alta sin red sigue funcionando.
- `SyncUploadNotice.tsx`: campo para elegir nuevo nombre cuando hay conflicto `blocked`.

### Pruebas (ejecutadas) — `conflictoUsername.test.ts` (12, nuevo)

Servidor simulado atómico e idempotente con unicidad global: detección sin efecto parcial (no hay espacio/membresía/perfil en servidor, cola intacta, username canónico local); bloqueo sin llamadas ni paso del lote siguiente; error de red ≠ conflicto; otro 23505 ≠ conflicto; resolución con reenvío del mismo `batch_id`, drenado completo (cabeza, cuenta y PATCH posterior) con verificación de valores de perfil/espacio/cuenta/membresía sin duplicados y aplicaciones exactas; respuesta perdida + reinicio con mismo payload byte a byte; conflicto y elección sobreviviendo a reinicio; elegido también ocupado; validaciones de resolución; contenido de lote cambiado. **Control negativo:** con la detección desactivada temporalmente 8 de 12 fallan (archivo restaurado y confirmado).

### Límites

- La cola FIFO y el RPC son dobles: no se probó PowerSync nativo, el SQL real de `aplicar_lote_sync`, RLS ni dos dispositivos. Se asume que el `UPDATE` local de la resolución genera un PATCH posterior en `ps_crud` (la prueba lo agrega a mano) y que es idempotente con el lote ya aplicado.
- `SyncUploadNotice.tsx` (UI) sin prueba automatizada ni verificación en dispositivo.
- No hay forma de saber de antemano si un nombre está libre (RLS lo impide con razón); la persona puede tener que reintentar. **Propuesto, no implementado:** un RPC `username_disponible` `SECURITY DEFINER` mejoraría la UX, pero añade superficie de enumeración y requiere migración revisada.
- Mientras un conflicto esté `blocked` no se reintenta automáticamente el nombre original aunque quedara libre.
- No se creó ni aplicó migración. `pnpm db:test` no se ejecutó (requiere entorno local preparado).

## 6. Archivos del cambio

Modificados: `app/src/lib/auth/{AuthProvider.tsx,parseAuthCallback.ts,parseAuthCallback.test.ts}`, `app/src/lib/supabase.ts` (cliente aislado; finales de línea normalizados a CRLF), `app/src/lib/sync/{SupabaseConnector.ts,SyncRecoveryStore.ts,SyncUploadError.ts,db.ts,db.web.ts}`, `app/src/lib/powersync/SyncUploadNotice.tsx`, `app/src/features/perfil/{datosPerfil.ts,perfilRepo.ts}`.
Nuevos: `app/src/lib/auth/{handleAuthCallback.ts,handleAuthCallback.test.ts,pendingAuthFlows.ts}`, `app/src/lib/sync/{UsernameConflictStore.ts,conflictoUsername.test.ts}`, este informe. Sin tocar Track A ni `packages/shared/src/domain/selectors.ts`; no se avisó ni hubo revisión de lmilo. `db.ts`/`db.web.ts` son infraestructura compartida: el cambio es una línea (construir `UsernameConflictStore`); `db.test.ts` del coordinador sigue pasando.

## 7. Verificaciones ejecutadas por este cambio

Ejecutadas en el host Windows **sin sandbox de SO** (sin aislamiento de red ni límites de recursos), con entorno saneado (`env -i` con PATH/SYSTEMROOT/TEMP/TMP/CI). Las pruebas usan dobles y no abren red; no se afirma aislamiento. La edición fue autorizada por el usuario; no se ejecutaron PoCs ni código del target con fines de investigación.

- `vitest run` (app): 23 archivos, 193 pruebas pasadas = 160 previas del coordinador (incluye las 5 de `db.test.ts`; no se atribuyen a este cambio) + 33 de este cambio (17 `handleAuthCallback`, 12 `conflictoUsername`, +4 netas en `parseAuthCallback`).
- `tsc --noEmit -p app/tsconfig.json`: sin errores.
- `eslint` sobre `src/lib/auth`, `src/lib/sync`, `supabase.ts`, `SyncUploadNotice.tsx`, `src/features/perfil`: sin hallazgos.
- No ejecutados: `pnpm db:test`, pruebas nativas/RLS/dos dispositivos, `expo lint` completo.
