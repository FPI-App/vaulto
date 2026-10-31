# @vaulto/app

App móvil de Vaulto: finanzas personales offline-first. Expo SDK 58 · Expo Router
(file-based) · React Native 0.88 · TypeScript 6 estricto · PowerSync 2 (SQLite cifrada con
SQLCipher) sobre Supabase.

> Tu vida financiera, en orden y a la vista.

## Requisitos

- Node 22.13+, 24.3+ o 26+; pnpm 9.12.0 (versión fijada por el monorepo).
- Para correr con módulos nativos (op-sqlite/SQLCipher, secure-store) necesitas un
  **development build**. **No funciona en Expo Go** por el adaptador nativo de SQLCipher.
- Después de actualizar el SDK, vuelve a generar e instalar el development build Android/iOS.
- Opcional: Supabase CLI para el entorno local.

## Puesta en marcha

```bash
# 1. Instalar dependencias (desde la raíz del monorepo; pnpm 9.12.0 fijado)
pnpm install --frozen-lockfile

# 2. Configurar variables de entorno de la app
cp app/.env.example app/.env
# Edita app/.env con EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
# (o la ANON_KEY legacy) y EXPO_PUBLIC_POWERSYNC_URL. Son públicas por diseño; la
# seguridad la da RLS. Nunca pongas aquí claves service_role ni cadenas de conexión.

# 3. (Opcional) Supabase local
pnpm supabase:start
pnpm db:migrate         # DESTRUCTIVO: ejecuta `supabase db reset` en la base local
pnpm db:types           # prepara los tipos en packages/shared (database.ts aún no se versiona)

# 4. Levantar el bundler
pnpm --filter @vaulto/app start    # o desde la raíz: pnpm app:dev
```

### Development build (módulos nativos)

```bash
pnpm app:prebuild       # genera ios/ y android/
pnpm app:android        # o: pnpm app:ios
```

## Estructura del spine

```
app/
├─ index.ts                 entry de expo-router
├─ app.json                 config Expo (scheme vaulto, plugins y rutas tipadas)
├─ metro.config.js          monorepo-aware (watchFolders + nodeModulesPaths) y alias web
└─ src/
   ├─ app/                  árbol de rutas (expo-router, file-based)
   │  ├─ _layout.tsx        providers globales + guard de rutas protegidas
   │  ├─ (auth)/            público: login · register · reset (Supabase real)
   │  └─ (app)/             protegido (Tabs)
   │     ├─ index.tsx       dashboard / Inicio (consume DeudasSelectors)
   │     ├─ cuentas/        ── Track A · lmilo
   │     ├─ movimientos/    ── Track A · lmilo
   │     ├─ categorias/     ── Track A · lmilo
   │     ├─ deudas/         ── Track B · edav (implementa DeudasSelectors)
   │     ├─ onboarding/     ── Track B · edav
   │     └─ perfil/         ── Track B · edav
   ├─ lib/
   │  ├─ supabase.ts        cliente Supabase (SecureStore en nativo, localStorage en web)
   │  ├─ db/                llaves SQLCipher, sesiones por usuario y migración de la base antigua
   │  ├─ powersync/         provider de la base local y aviso de subida
   │  ├─ sync/              base OP-SQLite/SQLCipher, conector Supabase y recuperación de abonos
   │  ├─ auth/              AuthProvider + useAuth (sesión Supabase)
   │  ├─ espacio/           espacio activo del usuario
   │  └─ deudas/            DeudasSelectorsProvider (SQLiteDeudasSelectors) por espacio activo
   ├─ components/           Screen · Button · Field · Placeholder
   └─ theme/                tokens (desde BRAND.md) + ThemeProvider + useTheme
```

Los tipos del esquema, los modelos de dominio puros y el `AppSchema` de PowerSync se
**importan del paquete compartido `@vaulto/shared`** (`../packages/shared`). La app no
los redefine.

## Costura entre tracks (no romper)

- **Capa de datos** en `@vaulto/shared`: tipos, `AppSchema` y reglas de dominio. La app
  importa desde ahí; nunca redefine tipos ni el `AppSchema`.
- **Contrato `DeudasSelectors`** (`packages/shared/src/domain/selectors.ts`, intocable): el
  dashboard (Track A) lo consume vía `useDeudasSelectors()`. `DeudasSelectorsProvider`
  (`src/lib/deudas/`) crea `SQLiteDeudasSelectors` (`src/features/deudas/data/deudasSelectors.ts`)
  con la base local y el espacio activo. La noop solo se usa mientras no hay espacio.
- La propiedad por carpeta (Track A / Track B / co-propiedad) está en `../docs/PLAN-MVP1.md`.

## Seguridad

- **RLS** en Supabase protege el servidor: cada fila es visible solo si su `espacio_id`
  pertenece al usuario (vía `espacio_miembro`).
- **SQLCipher** se exige al abrir bases con archivo y llave por usuario. La llave
  aleatoria se guarda en un servicio SecureStore separado al de la sesión. Si falta
  una llave se bloquea el arranque sin borrar información. Una base antigua se migra a
  una copia cifrada y el original se conserva. El cifrado efectivo y la migración tienen
  evidencia en Android (`../docs/VALIDACION-PRIORIDADES-2026-10-29.md`); en iOS y en
  dispositivos reales siguen pendientes.
- La variante web (`db.web.ts`) es solo para desarrollo: no cifra y se niega a abrir fuera de
  `__DEV__`.
- RLS ≠ cifrado local: ambos son necesarios. Ver `../ARQUITECTURA.md`.

## Pruebas locales

`pnpm --filter @vaulto/app test` ejecuta validaciones y repositorios sobre SQLite
en memoria (`node:sqlite`); no usa credenciales ni modifica bases de usuario.
`pnpm --filter @vaulto/shared test` cubre el dominio puro. Estas pruebas no sustituyen
las de RLS, sincronización ni SQLCipher en Android/iOS.

`pnpm infra:check` (desde la raíz) valida `app/.env` y los probes remotos sin escribir datos.
El perfil APK development está en `eas.json`; la vinculación EAS e instalación requieren
una cuenta Expo y un development build, no Expo Go. Detalle en
`../docs/VALIDACION-SYNC-CIFRADO-2026-10-27.md`.

## Convenciones

- TypeScript estricto, comillas simples, sin punto y coma final.
- Dominio en español (`Movimiento`, `Deuda`, `Cuenta`); infraestructura en inglés.
- Color reservado para significado (estado, dinero, acción); siempre con icono y signo.
  Deuda en violeta, NO rojo. Ver `.github/branding/BRAND.md`.
- Glass sutil: solo tab bar, headers sticky, sheets y tarjeta de saldo. Fallback sólido
  sin blur para gama baja.
- Montos con `fontVariant: ['tabular-nums']` y formato COP (`$ 1.250.000`) vía `formatCOP`
  de `@vaulto/shared`.
