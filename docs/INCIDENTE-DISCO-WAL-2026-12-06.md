# Incidente: disco lleno de WAL en Supabase (2026-12-06)

Estado: **abierto**. Postgres sigue caído al 2026-12-07. Identificadores de proyecto, instancia, IPs y correos omitidos porque el repositorio es público.

## Resumen

El Postgres de Supabase (plan Free, disco fijo de 2 GB) se quedó sin espacio. El WAL ocupaba 1.7 GB mientras los datos ocupaban 26.7 MB. Sin espacio, Postgres no puede terminar su recuperación y se reinicia en bucle. Por eso:

- iniciar sesión devuelve 500 `Database error querying schema`;
- PowerSync está desconectado y no sincroniza;
- el panel de Supabase no puede consultar la base.

La app sigue funcionando offline con su SQLite local.

## Línea de tiempo (UTC)

| Fecha | Evento | Fuente |
|---|---|---|
| 2026-06-28 | Primer despliegue de la instancia PowerSync | Historial de despliegues de PowerSync |
| 2026-07-05 | **Stop** de la instancia, 7 días después | Ídem |
| 2026-10-27 y 11-03 | Nuevos despliegues; reglas de sincronización v4 | Ídem |
| 2026-11-10 | **Stop** de la instancia, 7 días después del despliegue del 11-03 | Ídem; métricas sin datos hasta el 12-05 |
| 2026-12-06 ~03:19 | Despliegue: la conexión pasa del usuario `postgres` a un rol dedicado para PowerSync | Historial de despliegues; `powersync/service.yaml` (local, no versionado) |
| 2026-12-06 14:35 | Último keepalive y checkpoint de PowerSync, en LSN `2B/DA0000E0` | `powersync status` |
| 2026-12-06 22:27 → hoy | Postgres se reinicia unas 15.000 veces en 24 h con `could not write to file "pg_wal/xlogtemp…": No space left on device` | Logs de Postgres en Supabase |

## Causa

### Confirmado

- El disco está lleno de WAL, y Postgres no arranca porque no puede escribir. Fuentes: panel de infraestructura y logs de Postgres.
- **El plan Free de PowerSync deprovisiona las instancias que pasan más de 7 días sin despliegues ni clientes conectados.** Las dos paradas del historial (07-05 y 11-10) caen exactamente 7 días después de un despliegue.
- La documentación de PowerSync advierte que, si una instancia se detiene o se deprovisiona, **su slot de replicación se queda en Supabase y retiene WAL**. Cuando se redespliega, la instancia reprocesa todo desde cero.
- **El slot activo de PowerSync estaba al día al caer la base.** Su `last_lsn` (`2B/DA0000E0`) coincide con el final del WAL que reporta la recuperación (`redo done at 2B/DA000118`). Ese slot no es el que retenía el WAL.
- El volumen de datos es mínimo: PowerSync replicó 4 MB en 30 días. Las escrituras de la app no explican 1.7 GB.
- Descartado: la instancia «Production» de PowerSync nunca se desplegó y no tiene conexión ni slot.
- No hay ninguna migración remota desde el 2026-10-29.

### Supuesto, la explicación más probable

Una o más instancias deprovisionadas (en julio y en noviembre) dejaron slots inactivos que retuvieron WAL. A eso se sumó el WAL normal, que puede llegar hasta `max_wal_size` (1 GB), y el disco de 2 GB se llenó. El cambio de usuario de la conexión en el despliegue del 2026-12-05 (hora de Colombia) pudo dejar otro slot huérfano.

### Desconocido

- La lista real de slots y cuánto WAL retiene cada uno. Para saberlo hay que consultar `pg_replication_slots` con Postgres encendido.
- Si el archivado de WAL-G (`walg_enabled: true`, sin backups listados) también retuvo WAL.
- El origen exacto del crecimiento. Supabase Free y PowerSync guardan logs de 1 día, y todo lo anterior al 2026-12-06 22:27 UTC ya se borró.

## Opciones para recuperar el servicio

| Opción | Costo | Probabilidad | Riesgo |
|---|---|---|---|
| Pasar a Pro y reiniciar el proyecto (camino documentado por Supabase) | US$25/mes; se puede volver a Free después | Alta | Bajo |
| Ticket a soporte de Supabase | Gratis | Incierta; en Free no hay tiempo de respuesta garantizado | Bajo |
| «Restart project» sin pasar a Pro | Gratis | Baja: la documentación dice que en Free sigue caída hasta pasar a Pro | Bajo |
| Pausar y restaurar | Gratis | Baja | **Alto**: la pausa hace un respaldo que necesita la base encendida, y el proyecto no tiene backups (`backups: []`) |

No existe un camino de autoservicio gratuito documentado. Ninguno de los CLI puede liberar espacio, porque todos dependen de que Postgres acepte conexiones.

## Prevención (Propuesto, una vez la base esté arriba)

1. Revisar los slots y borrar los inactivos que no correspondan a la instancia activa:
   ```sql
   select slot_name, active, wal_status,
          pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) as retenido
   from pg_replication_slots;
   ```
2. Fijar `max_slot_wal_keep_size` en la mitad del disco o menos (por ejemplo, 512 MB con 2 GB), para que un slot abandonado se invalide antes de llenar el disco.
3. Evitar el deprovisionado por inactividad de PowerSync, o asumirlo: cada vez que la instancia se detenga, borrar su slot. `idle_replication_slot_timeout` resolvería esto, pero solo existe desde Postgres 18 y el proyecto usa 17.
4. Vigilar el tamaño del WAL y de los slots con una consulta periódica, y avisar antes del 70 % de disco.
5. Considerar backups: el proyecto no tiene ninguno. Hoy, los únicos datos fuera del disco caído son las copias locales de los teléfonos.

## Verificación ejecutada (solo lectura)

- `supabase projects list`, `backups list`, `postgres-config get` e `inspect db replication-slots` (falla con `ECONNREFUSED`).
- `powersync status`, `fetch instances` y `fetch config` de las dos instancias.
- Logs Explorer, Infraestructura, Observabilidad y Uso en el panel de Supabase.
- Salud, historial de despliegues, logs y métricas en el panel de PowerSync.
- Documentación de Supabase (tamaño de base y plan Free) y de PowerSync (slots, uso y facturación).
