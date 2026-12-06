# Hápticos

Los hápticos confirman, no decoran. Sirven al mismo propósito que el motion: comunicar causa y efecto. Librería: `expo-haptics` (nueva dependencia, #62).

## Mapa semántico (Propuesto, se implementa en #62)

Tipos `AndroidHaptics` confirmados en la documentación de `expo-haptics` (`Haptics.performAndroidHapticsAsync`) el 2026-12-06.

| Momento | Háptico | Tipo en Android (`expo-haptics`) |
|---|---|---|
| Confirmar un registro (guardar gasto, ingreso o abono) | Confirmación | `Confirm` |
| Saldar una deuda | Confirmación | `Confirm` |
| Deshacer / eliminar / archivar | Aviso corto | impacto ligero |
| Cruzar el umbral al deslizar una fila | Tic de segmento | `Segment_Tick` |
| Error de validación o acción rechazada | Rechazo | `Reject` |
| Cambiar de pestaña o de segmento | Selección | selección |
| Inicio del gesto atrás | Inicio de gesto | `Gesture_Start` |
| Presionar un botón común | Ninguno (solo acciones principales) | |

Los nombres de los tipos Android se confirman con la versión de `expo-haptics` instalada; en dispositivos o versiones sin soporte se usa el impacto o la selección equivalente.

## Reglas

- **Uno por acción.** No se encadenan hápticos; si hay varios eventos, gana el más importante.
- **Con significado y consistencia:** el mismo háptico siempre significa lo mismo.
- **Nunca por texto de un campo** al escribir (ni en el teclado de montos).
- **Ajuste «Vibración» en Perfil** (#62): encendido o apagado, por defecto encendido, y se respeta el ajuste de vibración y de reducir sensaciones del sistema. Si el sistema lo tiene apagado, no se vibra.
- El háptico nunca es la única señal: siempre hay un cambio visible o un mensaje.
