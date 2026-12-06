# Widgets y atajos (Fase 2, #48)

Especificación de diseño para la captura rápida de F2. Es **Propuesto**: se implementa y se valida en #48, y varias decisiones dependen de las capacidades de Android 17 y de la librería de widgets elegida.

## Principios

- **Dinero sin fricción:** ver el saldo y registrar en un toque.
- **Mismas reglas de marca:** color financiero fijo, signo además del color, cifras Space Grotesk, copys de [voz-y-tono.md](voz-y-tono.md).
- **Privacidad primero:** el widget se ve desde la pantalla de inicio sin desbloquear; por eso existe ocultar montos.
- Los widgets leen la base local; no necesitan internet.

## Widget pequeño: «Saldo»

| | |
|---|---|
| Tamaño | 2 × 2 celdas (mínimo 110 × 110 dp) |
| Contenido | Etiqueta «Disponible», saldo total en cifra grande (Space Grotesk, se reduce para caber `$ 999.999.999`) y un botón circular **+** «Registrar» |
| Toque en el widget | Abre Inicio |
| Toque en **+** | Abre la hoja de registro de gasto lista para escribir el monto (deep link) |
| Esquinas | Radio del sistema; en versión sin soporte, 22 dp |

## Widget mediano: «Saldo y últimos movimientos»

| | |
|---|---|
| Tamaño | 4 × 2 celdas (mínimo 250 × 110 dp); redimensionable a 4 × 3 |
| Contenido | Saldo disponible arriba, **los 3 últimos movimientos** (categoría o nombre, monto con signo, hora relativa) y el botón «Registrar» |
| Toque en un movimiento | Abre su detalle |
| Toque en el saldo | Abre Inicio |
| Toque en «Registrar» | Hoja de registro; mantener presionado abre un menú corto: Gasto, Ingreso |

Ejemplo sintético: `Mercado − $ 86.400`, `Sueldo + $ 3.900.000`, `Abono de Laura + $ 200.000`.

## Atajos del ícono (mantener presionado)

| Atajo | Etiqueta corta | Destino |
|---|---|---|
| Registrar gasto | Registrar gasto | Hoja de gasto |
| Registrar ingreso | Registrar ingreso | Hoja de ingreso |
| Ver movimientos | Ver movimientos | Pestaña Movimientos |

Máximo 3 atajos estáticos (hay margen para 4 en Android). Etiquetas de 10 a 25 caracteres con el glosario de la marca. Los íconos son de Lucide sobre la placa de marca, no el isotipo.

## Tile de Ajustes rápidos (opcional)

«Registrar gasto» como mosaico en el panel del sistema, con el ícono de Vaulto. Al tocarlo abre la hoja de gasto (desbloqueando si hace falta). Es **opcional**: se evalúa en #48 si el esfuerzo vale la pena frente a los widgets y atajos.

## Estados

| Estado | Pequeño | Mediano |
|---|---|---|
| Normal | Saldo y **+** | Saldo, 3 movimientos y «Registrar» |
| Sin datos (cuenta nueva) | «Empieza aquí» y **+** | «Aún no hay movimientos» y «Registrar» |
| Sin sesión | «Inicia sesión en Vaulto»; al tocar abre la app | Igual |
| Cargando | Cifra con skeleton estático, sin animación | Igual |
| Error de lectura | «No pudimos leer tus datos. Toca para abrir Vaulto.» | Igual |
| **Privacidad: ocultar montos** | Saldo como `$ ••••••`; **+** sigue funcionando | Saldo y montos ocultos; muestra categorías sin monto |

**Ocultar montos:** ajuste en Perfil («Ocultar montos en widgets»), apagado por defecto y sin datos reales en la vista previa del selector de widgets (se muestran cifras de ejemplo). Se evalúa también un toque en el ojo del widget para mostrarlos un momento.

## Interacción

- Objetivos táctiles de 48 dp; el **+** es de 48 dp.
- El widget se actualiza al cambiar los datos (registrar, sincronizar) y como máximo cada pocos minutos en segundo plano, sin vaciar la batería (periodicidad se fija en #48).
- Sin animaciones de conteo: el cambio es inmediato y, si el sistema lo soporta, con fundido corto.
- Etiqueta accesible: «Saldo disponible, cuatro millones ochocientos treinta y dos mil quinientos pesos. Doble toque para abrir» (ver [accesibilidad.md](accesibilidad.md)).

## Tema y Material You

- **Tema:** sigue el modo claro u oscuro del sistema con los neutros de [color.md](color.md).
- **Material You:** el fondo y la superficie del widget pueden tomar el color dinámico; **el saldo no cambia de color y los montos con signo conservan el verde, rojo y violeta de marca** (los colores financieros son fijos). Si el color dinámico da un contraste menor a AA contra el texto, se usa el neutro de Vaulto.
- Botón **+**: primario de marca `#2A4BE0` con ícono blanco (claro) o `#A9BDFF` con ícono `#121B47` (oscuro), aunque el resto sea dinámico.
- Vista previa del selector de widgets: con datos de ejemplo y el isotipo de color.
