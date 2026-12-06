# Auditoría UX de la app actual — línea base de la Fase D

**Issue:** #57 · **Fecha:** 2026-12-06 · **Build:** APK 0.1.0 (versionCode 2) · **Dispositivo:** Galaxy S20 FE, Android 16, escala de fuente 1,0.

Esta auditoría deja una línea base honesta antes de rediseñar. Las decisiones que se derivan están en el [ADR 0002](../../decisiones/0002-diseno-fase-d.md).

## Método

- **Inventario desde el código.** Se revisaron las rutas de `app/src/app/` y los componentes de `app/src/components/`, con citas `archivo:línea` contrastadas al azar.
- **Capturas en el dispositivo real.** Se tomaron por adb, con deep links `vaulto://`, en tema oscuro y claro (el tema sigue al sistema, `userInterfaceStyle: automatic`). Hay 26 capturas en [`capturas/`](capturas/).
- **Datos.** Se usó una cuenta de efectivo sintética, «Prueba sync F0», con dos movimientos de $1 y las categorías sembradas.
- **Privacidad (repo público).** Se taparon el nombre y el usuario del autor y se recortó la barra de estado para no mostrar notificaciones.
- **Burbuja ajena a la app.** El círculo oscuro con una laptop que aparece a la izquierda es una burbuja flotante del sistema del teléfono, no forma parte de Vaulto.

**No capturado.** Faltan las 6 pantallas sin sesión (login, registro, restablecer, nueva contraseña, verificación de correo y onboarding) y el detalle de deuda (no había deudas). Para capturarlas había que cerrar la sesión real o crear datos en la cuenta del autor. Se auditaron por código y se capturan con una cuenta sintética en #66 y #69.

**Conteo de pantallas.** La issue estimaba 31 pantallas. El inventario real tiene **21 pantallas de producto**: 5 de acceso, onboarding, 4 raíz, 10 formularios y detalles en modal, y el shell de sesión. Sin estados vacíos, de carga y de error, se capturaron 13 de 15 con sesión.

## Inventario de pantallas

| Pantalla | Ruta | Acceso | Carga | Error | Vacío | Éxito | Captura |
|---|---|---|---|---|---|---|---|
| Entrar | `/login` | sin sesión | botón | mensaje técnico (`e.message`) | — | redirige | — |
| Crear cuenta | `/register` | enlace | botón | mensaje técnico | — | aviso | — |
| Restablecer | `/reset` | enlace | botón | sí | — | aviso | — |
| Nueva contraseña | `/set-password` | recuperación | botón | validación | — | — | — |
| Verificación | `/auth/callback` | enlace externo | spinner | sí | — | sí | — |
| Onboarding | `/onboarding` | perfil incompleto | botón | alerta técnica | — | — | — |
| Inicio | `/` | pestaña | bloque vacío de 72 px | texto pulsable | sí | — | 01 |
| Movimientos | `/movimientos` | pestaña | **en blanco** | **no maneja** | sí, con CTA | — | 02 |
| Nuevo movimiento | `/movimientos/nuevo` | FAB «+» | botón | `String(e)` | sin cuentas | **sin aviso** | 03 |
| Editar movimiento | `/movimientos/[id]` | toque en fila | spinner | `String(e)` | no encontrado | sin aviso | 04 |
| Cuentas | `/cuentas` | «Ver cuentas» (fuera de la barra) | **en blanco** | sí | sí, con CTA | — | 05 |
| Nueva cuenta | `/cuentas/nueva` | «Nueva» | botón | genérico | — | sin aviso | 06 |
| Editar cuenta | `/cuentas/[id]` | toque en fila | spinner | sí | no encontrada | archivar sin aviso | 07 |
| Categorías | `/categorias` | cabecera de Movimientos | **en blanco** | alerta | sí, con CTA | — | 08 |
| Nueva categoría | `/categorias/nueva` | «Nueva» | botón | genérico | — | sin aviso | 09 |
| Editar categoría | `/categorias/[id]` | toque en fila | spinner | genérico | no encontrada | — | 10 |
| Deudas | `/deudas` | pestaña | spinner | sí | **sin CTA** | — | 11 |
| Nueva deuda | `/deudas/nueva` | «Nueva» | botón | `String(error)` | — | sin aviso | 12 |
| Detalle de deuda | `/deudas/[id]` | toque en fila | texto «Cargando…» | `String(error)` | sin abonos | abono sin aviso | — |
| Perfil | `/perfil` | pestaña | texto | **no maneja** | sí | alerta | 13 |
| Shell de sesión | `(app)/_layout` | raíz | spinner | sí | — | — | — |

## Inventario de componentes

| Componente | Usos aprox. | Estado |
|---|---|---|
| Text | transversal | Usa tokens: 8 variantes y 9 tonos |
| Screen | ~25 | Holgura de la barra fija en 112 px |
| Button | ~25 | 4 variantes y 2 tamaños; medidas fijas |
| Field | ~28 | El error no marca el campo como inválido para lectores de pantalla |
| Amount | ~18 | Formato COP con signo y dígitos tabulares. Bien hecho |
| Card, ListRow, EmptyState, IconBadge, CategoriaIcon | 5–18 | Usan tokens, con algunas medidas fijas |
| IconButton | ~11 | 44 px con etiqueta. Bien hecho |
| SegmentedControl | ~7 | **40 px sin `hitSlop`**, sin etiqueta de grupo |
| Chips | ~8 | 36 px más `hitSlop` 4 |
| TabBar | 1 | Etiqueta de 12 px; FAB de 52 px |
| PressableScale | ~6 | La única animación; respeta reducir movimiento |
| Logo / LogoMark | 2 | Isotipo «V» en bóveda con punto ámbar |
| Placeholder | 0 | Sin uso |

No existen bottom sheet, snackbar o toast, skeleton, selector de fecha propio ni componente de vista previa de monto reutilizable.

## Hallazgos priorizados

Gravedad: **C** crítico (bloquea o arriesga datos o la confianza en el dinero), **I** importante (degrada el uso diario), **M** menor.

| # | Gravedad | Hallazgo | Evidencia | Lo resuelve |
|---|---|---|---|---|
| 1 | C | **Teclado de monto ambiguo para COP.** El teclado numérico ofrece «.» y «,», pero en es-CO el punto separa miles: escribir `1.500` puede leerse como 1,5. COP no usa centavos. | captura 03 · `FormularioMovimiento.tsx` | #64 (input de monto) · #68 |
| 2 | C | **No hay ícono, ícono adaptativo ni splash propios.** El APK usa los de Expo. `tokens.ts` cita `.github/branding/BRAND.md`, que no existe. | `app/app.json` · `tokens.ts:1` | #58 · #59 · #63 |
| 3 | C | **Errores técnicos al usuario.** Se muestran `String(e)` y `e.message` en 9 lugares, incluidos login y registro. | `movimientos/nuevo.tsx:27` · `login.tsx:27` y otros | #64 (patrón de error) · #66–#69 |
| 4 | I | **Sin feedback de éxito.** Crear o editar movimiento, cuenta, categoría, deuda o abono vuelve atrás sin confirmar ni ofrecer Deshacer. | `nuevo.tsx` · `deudas/[id].tsx:63` | #64 (snackbar) · #62 |
| 5 | I | **Carga en blanco y sin patrón común.** Movimientos, Cuentas y Categorías muestran nada; Inicio deja un bloque vacío; Perfil y Deudas usan texto. | `MovimientosScreen.tsx:197` y otros | #64 (skeleton) |
| 6 | I | **Errores no manejados.** Movimientos y Perfil ignoran el error de su hook. | `MovimientosScreen.tsx:69` · `PerfilScreen.tsx:30` | #68 · #69 |
| 7 | I | **Estado de sync invisible.** Solo aparece un aviso si falla una subida. No hay indicador offline, aunque `netinfo` está instalado y sin usar. | `SyncUploadNotice.tsx:68` | #64 · #67 |
| 8 | I | **Barra inferior.** Las etiquetas se cortan («Movimien…»). El contenido pasa bajo la barra flotante sin degradado; no se comprobó si el último elemento queda accesible al final del scroll (la holgura es fija, 112 px). | capturas 01, 08 · `TabBar.tsx:63` · `Screen.tsx:9` | #64 · #67 |
| 9 | I | **Los filtros se cortan sin indicar desplazamiento** («Transferenci…»). | captura 02 | #68 |
| 10 | I | **Navegación inconsistente.** Cuentas y Categorías tienen cabecera propia con Volver y salen de rutas distintas; Cuentas no está en la barra; Movimientos y Deudas usan título simple. No hay gesto atrás con vista previa. | `CuentasScreen.tsx:34` · `CategoriasScreen.tsx:44` | #63 · #65 |
| 11 | I | **El detalle es un formulario de edición.** Tocar un movimiento abre «Editar movimiento» con «Eliminar» siempre visible, sin vista de solo lectura. | captura 04 | #68 |
| 12 | I | **Fecha de deuda escrita a mano** (`AAAA-MM-DD`) y prioridad como número del 0 al 5 sin explicar. Movimientos sí tiene selector. | captura 12 · `FormularioDeuda.tsx:41` | #69 |
| 13 | I | **El color de las categorías choca con el color financiero.** La paleta incluye el rojo y el verde de gasto e ingreso; una categoría verde parece ingreso. | capturas 09–10 · `FormularioCategoria.tsx:51` | #60 |
| 14 | I | **Motion mínimo.** Solo hay escala al presionar. `theme.motion` no se usa en ningún archivo; el modal hace *fade* aunque se pida reducir movimiento. | `PressableScale.tsx` · `alert.tsx:58` | #61 |
| 15 | I | **Sin hápticos.** `expo-haptics` no está instalado. | `package.json` | #62 |
| 16 | I | **Acciones sin confirmar.** Cerrar sesión y archivar cuenta no piden confirmación. | `PerfilScreen.tsx:45` · `cuentas/[id].tsx:56` | #69 |
| 17 | I | **Tipografía rígida.** Sin `maxFontSizeMultiplier` ni pruebas con fuente grande; cifras de millones en tarjetas estrechas. | — | #60 · #70 |
| 18 | M | **Objetivos táctiles de 40 px** en SegmentedControl. | `SegmentedControl.tsx:60` | #64 |
| 19 | M | **Copys inconsistentes.** «Mínimo 6 caracteres» en registro frente a 8 exigidos; «Egreso» frente a «Gasto»; «Debes a» frente a «Le debes a». | `register.tsx:66` · `set-password.tsx:17` | #66 · #68 · #69 |
| 20 | M | **Deudas vacía no tiene CTA**, a diferencia de Cuentas y Movimientos. | captura 11 | #69 |
| 21 | M | **Medidas fuera de escala.** `fontSize 38` en Inicio, holgura 112 y alturas 52/56/68 repetidas a mano. | `DashboardScreen.tsx:78` | #60 |
| 22 | M | **Perfil sin título ni avatar visible arriba.** La pantalla abre directo en el formulario. | captura 13 | #69 |
| 23 | M | **El saldo editable después de crear la cuenta** («Saldo inicial» en Editar cuenta) puede descuadrar el historial sin explicarlo. | captura 07 | #69 |
| 24 | M | **Inicio no muestra los últimos movimientos.** El dashboard solo tiene saldo, deudas y vencimientos. | captura 01 | #67 |

## Lo que funciona y se conserva

- `Amount`: formato `$ 1.250.000`, dígitos tabulares y signo explícito además del color.
- La deuda en violeta, no en rojo, y el color nunca solo.
- El modo oscuro en azul tinta, no en negro puro, y legible.
- Objetivos de 44 px en IconButton, etiquetas de accesibilidad en botones de ícono y barras de progreso.
- `PressableScale` respeta reducir movimiento.
- Estados vacíos con CTA en Movimientos y Cuentas.
