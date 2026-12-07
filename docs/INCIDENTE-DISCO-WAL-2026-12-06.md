# Incidente: disco lleno de WAL en Supabase (2026-12-06)

Estado: **mitigado** el 2026-12-07. Postgres volvió a funcionar tras «Restart project» y se ajustaron los límites de WAL. Identificadores de proyecto, instancia, IPs y correos omitidos porque el repositorio es público.

## Resumen

El Postgres de Supabase (plan Free, disco fijo de 2 GB) se quedó sin espacio: el WAL ocupaba 1.7 GB y los datos 26.7 MB. Sin espacio, Postgres no podía terminar su recuperación y se reiniciaba en bucle, unas 15.000 veces en 24 h. Durante la caída, iniciar sesión devolvía 500 `Database error querying schema` y PowerSync no sincronizaba. La app siguió funcionando offline con su SQLite local.

La causa no es un error del código ni de los datos. Los límites de WAL que trae el proyecto están dimensionados para un disco mucho mayor que 2 GB.

## Línea de tiempo (UTC)

| Fecha | Evento | Fuente |
|---|---|---|
| 2026-07-05 y 11-10 | La instancia PowerSync se detiene, 7 días después de un despliegue (deprovisionado por inactividad del plan Free) | Historial de despliegues de PowerSync |
| 2026-12-06 ~03:19 | Redespliegue de PowerSync con un rol dedicado de conexión | Historial de despliegues |
| 2026-12-06 14:35 | Último keepalive de PowerSync; el disco se llena | `powersync status` |
| 2026-12-06 22:27 → 12-07 23:01 | Bucle de reinicios con `could not write to file "pg_wal/xlogtemp…": No space left on device` | Logs de Postgres |
| 2026-12-07 23:01 | «Restart project» desde el panel; Postgres arranca y Auth vuelve a responder | Panel, `pg_postmaster_start_time()` |
| 2026-12-07 23:53 | `max_wal_size` y `max_slot_wal_keep_size` bajan a 1 GB | `supabase postgres-config update` |

## Causa

### Confirmado (con la base encendida)

- **Solo existe un slot de replicación**, el de PowerSync, y está activo y al día: retiene menos de 1 KB. **No había slots huérfanos.**
- La configuración del proyecto, sin ajustes propios (`postgres-config get` vacío), traía:

  | Parámetro | Valor | Efecto con un disco de 2 GB |
  |---|---|---|
  | `min_wal_size` | 1024 MB | Postgres recicla los archivos y mantiene al menos 1 GB de WAL en disco: la mitad del disco, de forma permanente |
  | `max_wal_size` | 4096 MB | El WAL puede crecer hasta el doble del disco entre checkpoints |
  | `max_slot_wal_keep_size` | 2048 MB | Un slot puede retener el disco entero antes de invalidarse |
  | `archive_timeout` | 120 s | Con cualquier actividad (por ejemplo, los keepalives de PowerSync) se cierra un archivo de WAL cada 2 minutos: el LSN avanzó 32 MB en 3 minutos sin escrituras de la app |

- Al recuperarse, el directorio de WAL quedó en 68 archivos (1040 MB), es decir, el piso de `min_wal_size`.
- La app escribe muy poco: PowerSync replicó 4 MB en 30 días.
- El plan Free de PowerSync deprovisiona las instancias con más de 7 días sin despliegues ni clientes, y su slot queda en Supabase. Ocurrió dos veces.

### Supuesto, cómo se llenó el disco

Con 1 GB de WAL fijo por `min_wal_size`, cualquier pico podía consumir el resto del disco sin que ningún límite lo frenara, porque todos superaban los 2 GB. Candidatos para ese pico: el retraso del slot mientras PowerSync estaba detenido o reprocesando tras el redespliegue del 12-06, o checkpoints que se atrasaron.

### Desconocido

- Qué pico concreto pasó de 1 GB a 2 GB. Supabase Free y PowerSync guardan logs de 1 día, y todo lo anterior al 2026-12-06 22:27 UTC se perdió.

## Mitigación aplicada

1. «Restart project» en el panel. Bastó para arrancar, en contra de lo que anticipaba la documentación del plan Free.
2. `max_wal_size` de 4 GB a **1 GB** y `max_slot_wal_keep_size` de 2 GB a **1 GB**, los mínimos que permite Supabase. `min_wal_size` no se puede cambiar desde el CLI: devuelve `Unrecognized key`.

Verificado después: los valores nuevos están en `pg_settings`, Auth responde con normalidad (400 ante credenciales inválidas) y PowerSync está conectado, con el slot `reserved`.

## Riesgo residual

- El WAL se queda en unos 1 GB fijos (≈60 % del disco con el sistema), por `min_wal_size`.
- Un slot atascado puede retener hasta 1 GB antes de invalidarse. En el peor caso todavía se acercaría al límite de 2 GB, aunque bastante menos que antes.
- El proyecto **no tiene backups** (`backups: []`).

## Propuesto

1. Pedir a soporte de Supabase que baje `min_wal_size` (por ejemplo, a 80 MB), porque el CLI no lo permite. Es lo que eliminaría el piso de 1 GB.
2. Vigilar el disco: consultar `pg_ls_waldir()` y `pg_replication_slots` de forma periódica y avisar antes del 70 %.
3. Asumir el deprovisionado de PowerSync Free: si la instancia se detiene, borrar su slot o volver a desplegar antes de 7 días.
4. Exportar backups lógicos periódicos (`supabase db dump`), porque el plan Free no los incluye.

## Verificación ejecutada

- Con la base caída: CLI de Supabase y PowerSync, Logs Explorer, y paneles de Supabase y PowerSync.
- Con la base arriba (solo lectura): `inspect db replication-slots`, `inspect db db-stats` y `db query` sobre `pg_settings`, `pg_stat_archiver`, `pg_ls_waldir()` y `pg_replication_slots`.
- Cambio aplicado con aprobación del usuario: `postgres-config update` con `max_wal_size` y `max_slot_wal_keep_size`.
