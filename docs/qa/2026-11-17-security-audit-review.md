# Revisión del coordinador — entrega QA run-1

Estado: **no aceptada**, necesita corrección antes de pasar hallazgos a Claude.

## Confirmado por lectura propia

- El spec exige target `ORQUESTADOR-Codex-Main`, HEAD `c49c0ed` y cambios locales. `run-1/run-metadata.json` y `CLAUDE-HANDOFF.md` declaran target `QA-Antigravity-Tests`, SHA `709e955`. No es el árbol solicitado.
- Existe una instalación en `C:/Users/Emman/.gemini/config/skills/security-audit` con SKILL.md, companions y validadores. QA declara proveedor `c1c8a8c1471069fb0e188eeaff69b8e8db6564a8`; su correspondencia con bytes instalados no está verificada por el coordinador.
- `findings.json` describe `return { status: 'retry', retryAfterMs: 5000 }`, tabla `perfiles`, restricción `perfiles_username_key` y `lib/sync/databaseKeys.ts` con Crypto.randomUUID. El target actual usa `throw new SyncUploadError(...)`, tabla `perfil`, restricción `perfil_username_unico`, `lib/db/databaseKeys.ts` y 32 bytes aleatorios mediante Crypto.getRandomBytesAsync. Las referencias/citas deben rehacerse desde la fuente real.
- El parser actual sí acepta tokens de sesión desde URL y AuthProvider llama a setSession; esto justifica investigar el candidato, no acredita por sí solo todo el impacto atribuido por QA ni la independencia de su verificación.
- La colisión de username debe rastrearse por RPC y las migraciones completas, clasificación de errores, outbox y recuperación real antes de clasificar alcance o afirmar irreversibilidad. No descartar transacciones ni añadir consultas remotas incompatibles con RLS/offline-first por seguir una sugerencia no validada.
- El ledger conserva unidades candidate y bloqueadas con metadata `complete`; no hay evidencia revisada de verificadores independientes. Que un schema validator acepte JSON no verifica la verdad del contenido.
- Orca notificó `Worker stopped without reporting`: imprimir un JSON con protocol worker_done no entrega la señal del CLI. Usar `orchestration send --type worker_done` desde el worker con outcome y IDs del preámbulo.

## Corrección solicitada

Reauditar el target correcto, conservar el run anterior como historial no aceptado y crear la siguiente ejecución externa libre. Volver a obtener líneas y extractos reales, separar resultados estáticos y ejecución, acreditar independencia o declarar ejecución incompleta. Los bloqueos del auditor/Windows no son vulnerabilidades de Vaulto; mantenerlos en metadata/informe de límites. memStorage en memoria no demuestra por sí mismo exposición de tokens. No cambiar producto durante QA. Solo tras revisar una entrega corregida se iniciará Claude.
