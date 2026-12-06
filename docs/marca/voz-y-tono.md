# Esencia, voz y tono

> Origen: la esencia y los atributos (claro, confiable, sereno) vienen del BRANDBOOK v0.1; los copys y el glosario son de la Fase D (#66, #68, #69).

## Esencia

Vaulto es un organizador financiero personal para Colombia: reúne ingresos, gastos, deudas en ambos sentidos y abonos en una vista clara que funciona sin internet. No es un coach de ahorro ni un banco. Es la libreta ordenada de alguien que quiere estar tranquilo con su plata.

| Atributo | Se nota en | No es |
|---|---|---|
| Claro | Una idea por pantalla, cifras grandes y legibles | Un tablero lleno de gráficos |
| Confiable | Nada se pierde; todo se puede deshacer | Una app que pregunta de más |
| Sereno | Colores calmados, movimiento suave | Alarmista ni regañón |
| Cercano | Tuteo y palabras de todos los días | Informal en exceso o con chistes con el dinero |

## Voz

- **Español de Colombia, tuteo.** «Registra tu gasto», no «registre» ni «registrá».
- **Palabras de todos los días.** Si tu mamá no lo diría, no va en la app.
- **Frases cortas, verbo primero** en botones y acciones: «Guardar», «Registrar gasto», «Abonar».
- **Sin culpa.** Informamos, no juzgamos: «Este mes gastaste más en Mercado», no «¡Gastaste demasiado!».
- **Sin jerga financiera ni técnica.** Nada de «sincronización fallida», «excepción», «null» ni «error 500».
- **Sin signos de exclamación**, salvo en la celebración de saldar una deuda (una sola).
- **Sin emojis** en la interfaz.

## Glosario

| Usa | Evita | Nota |
|---|---|---|
| **gasto** | egreso, erogación | Pantallas, botones y snackbars |
| **ingreso** | entrada, abono (abono es otra cosa) | |
| **me deben** | cuentas por cobrar, acreencia | Deuda a mi favor |
| **debo** | cuentas por pagar, pasivo | Deuda a cargo mío; «Le debo a Laura» |
| **abono** | pago parcial, amortización | Un pago que reduce una deuda |
| **cuenta** | wallet, bolsillo | Donde está la plata: efectivo, ahorros, billetera |
| **medio de pago** | método de pago, instrumento | Tarjeta, transferencia, efectivo |
| **saldo** | balance, posición | |
| **saldar** | liquidar, cancelar la deuda | Cuando la deuda llega a $ 0 |
| **archivar** | eliminar (si se puede recuperar) | Eliminar solo si es definitivo |

## Ejemplos de copys

### Errores: humano, con una acción

Un error dice qué pasó en términos de la persona y qué puede hacer. Nunca muestra `String(e)` ni códigos.

| Mal | Bien |
|---|---|
| `Error: PGRST301 JWT expired` | Tu sesión venció. Inicia sesión de nuevo para seguir. |
| «Falló la sincronización» | No pudimos sincronizar. Tus datos están a salvo en este celular; lo intentamos de nuevo cuando haya internet. |
| «Campo inválido» | Escribe un monto mayor a $ 0. |
| «Mínimo 6 caracteres» (cuando se exigen 8) | Usa al menos 8 caracteres. |
| «Operación no permitida» | No puedes borrar una cuenta con movimientos. Puedes archivarla. |

Siempre hay un botón de salida clara: «Reintentar», «Iniciar sesión», «Archivar».

### Confirmaciones (snackbar)

Pasado simple, corto, con Deshacer cuando se puede revertir (ADR 0002, #64).

| Acción | Texto | Acción del snackbar |
|---|---|---|
| Registrar gasto | Gasto de $ 86.400 guardado | Deshacer |
| Registrar ingreso | Ingreso de $ 3.900.000 guardado | Deshacer |
| Abonar | Abono de $ 200.000 a Laura registrado | Deshacer |
| Archivar cuenta | Cuenta «Ahorros *1234» archivada | Deshacer |
| Saldar deuda | Deuda con Laura saldada | (celebración breve) |

Confirmaciones **previas** solo para lo que no se puede deshacer o es sensible: «¿Cerrar sesión? Tus datos siguen guardados en este celular.» con botones «Cerrar sesión» y «Cancelar» (no «Sí» y «No»).

### Estados vacíos

Una frase que explica el valor y un botón principal. Sin culpa y con vida (ver [iconografía](iconografia.md)).

| Pantalla | Texto | Botón |
|---|---|---|
| Movimientos | Aún no hay movimientos. Registra tu primer gasto o ingreso y aquí verás el resumen. | Registrar movimiento |
| Cuentas | Agrega dónde tienes tu plata: efectivo, ahorros o una billetera. | Agregar cuenta |
| Deudas | Aquí llevas lo que debes y lo que te deben. Empieza por la primera. | Agregar deuda |
| Búsqueda | No encontramos movimientos con «mercado». Prueba con otra palabra. | Limpiar búsqueda |

### Otros

- **Cargas:** skeleton, no texto. Si tarda, «Cargando tus movimientos…».
- **Sin conexión:** «Sin internet. Puedes seguir usando Vaulto; se sincroniza después.» Es un aviso calmado, no un error.
- **Fechas:** «Hoy», «Ayer», «Domingo 6 de diciembre»; vencimientos con días: «Vence en 3 días».
- **Direcciones de deuda:** «Le debes a Laura» / «Ana te debe» (no «Debes a»).
