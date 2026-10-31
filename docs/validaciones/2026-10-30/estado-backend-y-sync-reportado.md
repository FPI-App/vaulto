# Estado del backend y de las reglas de sync — 30/10/2026 (reportado por el coordinador)

Este registro recoge hechos que el **coordinador** informó el 30/10/2026 a partir de comprobaciones de solo lectura. **DEV no repitió ninguna de ellas**: no tuvo credenciales ni acceso remoto, y no ejecutó SQL ni escrituras. Se documentan para que la revisión sepa de dónde sale cada afirmación. No contiene secretos, URLs de conexión ni identificadores de sesión.

## Reportado por el coordinador (no verificado por DEV)

| Tema | Resultado informado | Estado |
|---|---|---|
| Reglas de sync en PowerSync Cloud | La configuración remota, obtenida por *fetch* el 30/10, usa Sync Streams `edition: 3` y coincide byte a byte con `powersync/sync-config.yaml`. | Reportado; el hash lo compara el coordinador |
| Migraciones remotas | Historial 0001 a 0016 | Reportado |
| Triggers de guarda | 8 | Reportado |
| RLS | Activa en 8 tablas de dominio | Reportado |
| RPC | `aplicar_lote_sync` y `cancelar_lote_abono` ejecutables por `authenticated` y no por `anon` | Reportado |
| Concesiones | 0 de DELETE y 0 de TRUNCATE a roles cliente | Reportado |

## Comprobado localmente por DEV (solo lectura del repositorio)

- `powersync/sync-config.yaml` declara `config.edition: 3` y un stream `vaulto` con `auto_subscribe: true`.
- Su consulta de `perfil` es `WHERE id = auth.user_id()`: solo sincroniza el perfil propio.
- `supabase/sync_rules.yaml` usa `bucket_definitions` (formato legacy) y `supabase/powersync/docker-compose.yml` fija la imagen `journeyapps/powersync-service:1.27.0`.
- SHA-256 del blob versionado de `powersync/sync-config.yaml` (finales de línea LF): prefijo `4bd50a03b6bc6edf`. El árbol de trabajo en Windows tiene finales CRLF y da otro hash; para comparar con el remoto hay que usar el contenido del blob o normalizar los finales de línea.

## Diferencias que la documentación debe respetar

- **No son equivalentes literales:** `sync-config.yaml` (Sync Streams, nube) y `sync_rules.yaml` (bucket definitions legacy, solo PowerSync autoalojado 1.27.0). No se cambió el legacy porque no se verificó el soporte de esa versión autoalojada.
- **RLS de `perfil` más amplia que el sync actual:** la RLS permite leer perfiles de otros miembros del espacio; el sync solo entrega el propio.

## Propuesto, no aplicado

- La publicación `powersync` se creó `FOR ALL TABLES` en la migración 0003 y envía también esquemas ajenos al dominio (`auth`, `vault`, `private`) al servicio. Restringirla a las ocho tablas del dominio es una **propuesta de endurecimiento**: requiere una migración revisada y una autorización aparte. No se aplicó nada.

## No cubierto por este registro

Pruebas nativas del día, sincronización entre dispositivos, comportamiento remoto ante pérdida de respuesta y la causa del reintento tardío (Issue #25). Los criterios pendientes del Issue #18 siguen pendientes.
