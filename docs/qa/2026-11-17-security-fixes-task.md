# Claude — valida y corrige candidatos de seguridad

El usuario ordenó instalar las skills de Cloudflare en Antigravity, auditar y después pasar a Claude para instalar las mismas skills y corregir. QA entregó `C:/Users/Emman/security-audit-skill/vaulto/run-2`. Esta es la fase dependiente autorizada de Claude: verificación propia de cada candidato y correcciones mínimas sustentadas. No interpretes el informe como especificación infalible.

PROHIBIDO BORRAR ARCHIVOS O CARPETAS, INCLUIDOS TUS TEMPORALES (REMOVE-ITEM, RM, DEL, ERASE, RD, RMDIR O EQUIVALENTES). PROHIBIDO IMPRIMIR SECRETOS. ENMASCARA PASSWORD, TOKEN, COOKIE, AUTHORIZATION Y CADENAS DE CONEXIÓN EN LOGS Y REPORTES.

## Target y preservación

- Trabaja en `C:/Users/Emman/orca/workspaces/Vaulto/ORQUESTADOR-Codex-Main`, HEAD inicial `c49c0ed46eb257777206da5ebb6e2dd1557f9955`, rama `orchestration/issue-26`, árbol modificado. Lee AGENTS.md, README, docs/PLAN-MVP1.md, manifiestos/lockfile y los informes QA. No uses como target tu antigua rama DEV ni la rama QA.
- Conserva cambios previos de AGENT_BOARD.md, app/package.json, pnpm-lock.yaml, app.json y TODOS los informes/artefactos sin seguimiento. La prueba nueva `app/src/lib/sync/db.test.ts` del coordinador tiene 5 casos y NO pertenece a tus fixes: preservarla. No modificar manifiestos/lockfile para instalar la skill. Sin checkout, rebase, merge, reset, clean, push, publicaciones ni cierre de issues. No escribas bases remotas ni ejecutes migraciones/reset. No leas ni imprimas archivos .env o credenciales. Android aplazado; iOS excluido de #21.
- Permisos de producto: puedes modificar autenticación, perfil/onboarding y sync necesarios para los candidatos verificados, sus pruebas y un informe nuevo `docs/qa/2026-11-17-security-fixes-claude.md`. No Track A ni contrato `packages/shared/src/domain/selectors.ts`. Cambios compartidos deben quedar acotados y reviewables; no afirmar aviso/revisión de lmilo. Si hace falta SQL, preparar una migración revisable sin aplicarla; no cambiar semántica canónica/contrato offline-first para evitar resolver el problema.

## Instalación de la skill

- Proveedor: https://github.com/cloudflare/security-audit-skill, ruta `skills/security-audit`, revisión declarada por QA `c1c8a8c1471069fb0e188eeaff69b8e8db6564a8`.
- Instala esa revisión para Claude en la ubicación soportada por su CLI; comprueba ayuda/documentación oficial antes de elegir flags/ruta. Si ya existe, verifica y reutiliza, no sobrescribas ni borres. La instalación está autorizada únicamente para esta skill y sus companions/validadores. QA tiene copia en `C:/Users/Emman/.gemini/config/skills/security-audit`; verifica correspondencia con el proveedor antes de reutilizarla. No ejecutar instaladores del target ni instalar sus dependencias. Registra SHA proveedor, método, ruta y comprobación de contenido. Lee SKILL.md y companions pertinentes explícitamente si no se autodetecta en la sesión.

## Límites y revisión independiente

- `run-1` fue rechazado (target incorrecto y citas inventadas). `run-2` mejora las citas pero metadata dice **incomplete** por ausencia de verificadores independientes. El coordinator acepta solo su utilidad como análisis estático parcial; NO acepta la auditoría integral como completada ni las severidades/impactos como hechos probados.
- La observación `in-memory-plaintext-token-storage-web` es inválida en el target actual: `app/src/lib/supabase.ts` usa `storage: Platform.OS === 'web' ? undefined : ExpoSecureStoreAdapter`, no memStorage. No implementar BFF ni cambiar persistencia web a partir de ese supuesto. Señalar la refutación en tu informe.
- En la fase de investigación sigue la política de la skill para ejecución de código: sandbox SO sin red externa, entorno allowlist saneado, target/toolchain solo lectura, escritura scratch asignado y límites de recursos. Si faltan controles no ejecutar PoCs/código del target y registrar la limitación. La posterior edición del producto está expresamente autorizada por el usuario; distingue edición de validación dinámica y no afirmes tests ejecutados si esos controles los impiden. Para hechos de librerías/API usa Context7/docs oficiales; no inventes state/verifier ni flags Supabase por analogía.
- Valida de forma independiente el flujo de entrada, control y efecto antes de cambiarlo. Si un candidato no se sostiene, refútalo con evidencia. Si lo confirma fuente pero falta runtime, explica ese límite y el efecto exacto, no inventes reproducciones, exfiltración ni ataques nativos. Repite las prohibiciones en prompts delegados y revisa acciones/evidencias.

## Candidato A — tokens de sesión en deep links

Parser `app/src/lib/auth/parseAuthCallback.ts` acepta access_token/refresh_token por parámetros de URL y AuthProvider.tsx llama a setSession. Cliente ya configura flowType pkce. Analiza enlaces iniciales y eventos, sesión activa, registro/confirmación de email y recuperación de contraseña, incluyendo token_hash/verifyOtp (no dejes una vía equivalente sin examinar).

Corrige el ingreso de sesiones no vinculadas a un flujo legítimo sin romper registro/recuperación. Rechazar la rama de tokens crudos puede ser parte del fix; no imponer un state propio que Supabase no emita o no devuelva. Verifica cómo se enlaza PKCE con el verifier local y qué ocurre con OTP. Aporta regresiones sustanciales para tokens en query/fragment, callbacks mixtos, callback no solicitado y recorridos legítimos afectados; no solo tests que reflejen el parser.

## Candidato B — conflicto de username y cola bloqueada

Comprueba `perfil_username_unico` en migraciones completas, comprobarUsername en SQLite, RPC aplicar_lote_sync, SupabaseConnector y recuperación/UI. Hoy 23505 cae en SyncUploadError retry y SyncRecoveryStore solo registra lotes de abono con 23514. Confirma el alcance y si es seguridad o un defecto de disponibilidad de producto, sin inventar irreversibilidad.

Si se confirma, implementa resolución real que conserve datos, atomicidad e identidad de lotes: cambiar retry por conflict solamente NO basta para desbloquear una cola FIFO. No completar/descartar la transacción rechazada, mutar internals de PowerSync, falsificar recibos, reescribir un lote ya aplicado, usar cancelar_lote_abono con lotes de perfil ni agregar consulta global de perfiles incompatible con RLS. Un update posterior al head bloqueado tampoco demuestra recuperación: verifica el drenado y los valores de perfil/cuenta/espacio. Respeta alta sin red y preservación del username canónico. Necesita regresión de conflicto, resolución elegida, reintento/reinicio y operación posterior sin pérdida/duplicado. Si requiere ampliar protocolo, presenta diseño concreto y alcance antes de alterar SQL crítico; entrega avances independientes de auth y bloqueo residual preciso.

## Entrega

Entrega instalación verificada, ref y baseline dirty, cada candidato validado/refutado, cambios/diff, pruebas y resultados propios, límites y riesgos. No atribuyas las 160 pruebas previas del coordinador a tu cambio. Calidad pertinente: tipos, lint y suites de regresión, según controles disponibles; no alterar configuración global para habilitar herramientas. No commits que mezclen archivos previos; se acepta diff local, sin push. El coordinador revisará y luego QA verificará correcciones.

Finaliza con señal real CLI worker_done desde tu dispatch/pane, no imprimas un JSON simulado. Usa el preámbulo de Orca con task/dispatch/from correctos, outcome succeeded solo si cumpliste el alcance y failed si quedas bloqueado; incluye report-path y resumen de límites.
