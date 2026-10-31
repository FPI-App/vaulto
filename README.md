# Vaulto

> Tu vida financiera, en orden y a la vista. En menos de un minuto sabes cómo estás. Aunque no tengas señal.

**Vaulto** es una app de finanzas personales **offline-first** para Colombia/LATAM. Unifica en una sola vista accionable lo que hoy vive disperso entre notas, Excel y apps bancarias: cuentas, movimientos, deudas bidireccionales (*yo debo* / *me deben*) y pagos. Responde una sola pregunta: **¿con lo que tengo y lo que falta, llego o no llego?**

- **Equipo:** edav + lmilo
- **Mercado inicial:** Colombia (COP)
- **Modelo de negocio:** freemium
- **Org GitHub:** [FPI-App](https://github.com/FPI-App)

Documentación de producto (brief, análisis, brandbook) en el repo [`docs`](https://github.com/FPI-App/docs). Estándares y branding en [`.github`](https://github.com/FPI-App/.github).

---

## Stack

| Capa | Tecnología |
|---|---|
| **App** | Expo + React Native + TypeScript, Expo Router (tabs + rutas protegidas) |
| **Base de datos local** | SQLite cifrada con **SQLCipher** (cifrado en reposo) |
| **Sincronización** | **PowerSync** sobre Supabase + cola local atómica por lote (RPC `aplicar_lote_sync`). El merge por campo y el LWW por reloj son diseño futuro y **no están implementados** (ver `ARQUITECTURA.md` §2) |
| **Backend** | **Supabase**: Auth (correo/contraseña), Postgres, **RLS obligatorio**, Storage |
| **Edge functions** | Supabase Functions (Deno) |
| **Servicios futuros** | Render (parsers, jobs) — aún no existen |

---

## Estructura del repositorio

Monorepo simple con workspaces de **pnpm**. Un solo paquete compartido, sin sobre-ingeniería.

```
vaulto/
├─ app/                  # App Expo / React Native (TypeScript)
│  ├─ src/
│  │  ├─ app/            # Rutas Expo Router (tabs, rutas protegidas)
│  │  ├─ components/     # Componentes UI reutilizables
│  │  ├─ features/       # Lógica por dominio (movimientos, deudas, cuentas...)
│  │  ├─ lib/
│  │  │  ├─ db/          # Llaves, sesiones y migración de la base local cifrada
│  │  │  ├─ sync/        # Base PowerSync + SQLCipher, conector de subida y recuperación de abonos
│  │  │  ├─ powersync/   # Provider de la base local y aviso de subida
│  │  │  ├─ deudas/      # DeudasSelectorsProvider (adaptador SQLite de DeudasSelectors)
│  │  │  └─ supabase.ts  # Cliente Supabase (auth)
│  │  └─ theme/          # Tokens del brandbook (paleta, tipografía, radios)
│  └─ assets/
├─ packages/
│  └─ shared/            # @vaulto/shared — código que cruza cliente/servidor
│     └─ src/
│        ├─ types/       # Tipos del esquema (generados de Postgres + manuales)
│        ├─ domain/      # Dominio puro (saldos, deudas) y el contrato `selectors.ts` (`DeudasSelectors`)
│        └─ powersync/   # Definición del esquema de sincronización PowerSync
├─ supabase/             # Backend gestionado (no es un servidor)
│  ├─ migrations/        # Migraciones SQL versionadas
│  ├─ policies/          # Políticas RLS documentadas
│  └─ functions/         # Edge functions (Deno)
├─ docs/                 # Documentación interna mínima del repo (ADRs, runbooks)
└─ .github/workflows/    # CI
```

La decisión de usar un solo repo (no separar frontend/backend) y su justificación están en [`docs/decisiones/0001-repo-mono.md`](docs/decisiones/0001-repo-mono.md). La arquitectura de datos y sync en [`ARQUITECTURA.md`](ARQUITECTURA.md).

---

## Requisitos previos

- **Node** 22.13+, 24.3+ o 26+ (requisitos de Expo SDK 58; gestionado con [mise](https://mise.jdx.dev/))
- **pnpm 9.12.0**, la versión fijada en `package.json` (`corepack enable && corepack prepare pnpm@9.12.0 --activate`). No uses `pnpm@latest`.
- **Supabase CLI** ([instalación](https://supabase.com/docs/guides/cli))
- **Expo / EAS**: la app corre con `expo` (incluido como dependencia). Para builds nativas, [EAS CLI](https://docs.expo.dev/eas/).
- **Docker** (para levantar Supabase en local)

---

## Cómo correr el proyecto

Orden de levantado: **infra → migraciones → app**.

```bash
# 1. Instalar dependencias respetando pnpm-lock.yaml (todo el workspace)
pnpm install --frozen-lockfile

# 2. Copiar variables de entorno y completarlas (sin commitearlas)
cp .env.example .env          # scripts de infraestructura (pnpm infra:check)
cp app/.env.example app/.env  # la app Expo
# Completa con tus credenciales de Supabase (ver supabase/README.md)

# 3. Levantar Supabase en local (Postgres + Auth + Storage)
pnpm supabase:start

# 4. Preparar la base local: ejecuta `supabase db reset` (ver advertencia abajo)
pnpm db:migrate

# 5. Arrancar el servidor de desarrollo de Expo
pnpm app:dev
```

> **`pnpm db:migrate` borra y recrea la base local.** Ejecuta `supabase db reset`; no aplica migraciones de forma incremental. Verifica el destino antes de correrlo y obtén autorización explícita si no es tu entorno local desechable. Nunca lo apuntes a un proyecto remoto con datos.

> **Expo Go no sirve para esta app.** SQLCipher (`@op-engineering/op-sqlite`), PowerSync y `expo-secure-store` requieren código nativo: necesitas una *development build* (`pnpm app:prebuild` + `pnpm app:android` / `pnpm app:ios`, o el perfil `development` de EAS). Si cambias el SDK o módulos nativos, vuelve a compilarla. El bundler (`pnpm app:dev`) solo sirve el JavaScript a esa build; un bundle exportado no demuestra ejecución nativa.

---

## Scripts útiles

| Comando | Qué hace |
|---|---|
| `pnpm app:dev` | Arranca el servidor de desarrollo de Expo |
| `pnpm app:prebuild` | Genera los proyectos nativos (android/ios) |
| `pnpm supabase:start` | Levanta Supabase local con Docker |
| `pnpm supabase:stop` | Detiene Supabase local |
| `pnpm db:migrate` | **Destructivo:** `supabase db reset` sobre la base local (borra y recrea, aplica migraciones y seed) |
| `pnpm test` | Pruebas del workspace (Vitest); no sustituyen las nativas, de RLS ni de sync entre dispositivos |
| `pnpm db:test` | Pruebas SQL (pgTAP); solo con un entorno local preparado |
| `pnpm infra:check` | Valida `.env` y sondea endpoints remotos sin escribir datos |
| `pnpm db:types` | Regenera los tipos TS del esquema en `packages/shared` |
| `pnpm lint` | Linter en todo el workspace |
| `pnpm typecheck` | Chequeo de tipos en todo el workspace |

---

## Convenciones

- **Idioma:** español. Dominio de negocio en español (`movimiento`, `cuenta`, `deuda`); código de infraestructura en inglés.
- **Commits:** en español, en imperativo. Ej: `Agrega tabla movimientos con RLS`, no `Agregada tabla`.
- **TypeScript** estricto. Comillas simples. Sin punto y coma final.
- **Campos transversales del esquema desde el día 1:** ver [`ARQUITECTURA.md`](ARQUITECTURA.md). Toda tabla nueva los respeta.

---

## Licencia

Propietario. © FPI-App. Todos los derechos reservados.
