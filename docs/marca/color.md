# Color

> Origen: la regla «el color comunica estado y dinero, no decora», la deuda en violeta y el ámbar escaso vienen del BRANDBOOK v0.1. La escala primaria es la de la dirección C (#58). Los valores finales de código se fijan en #60.

## Reglas

1. **El color nunca va solo.** Todo ingreso, gasto, deuda o alerta lleva además signo (`+ $ 3.900.000`, `− $ 86.400`) o ícono (flecha de dirección en deudas). Así se lee igual con daltonismo.
2. **El color financiero es fijo.** Ingreso, gasto, deuda y alerta **no cambian** con Material You, con el tema ni con el color de acento del usuario (ADR 0002).
3. **El azul de marca es fijo.** El color dinámico es opcional y solo toca superficies y acentos neutros (fondos, chips, íconos inactivos), nunca el primario de marca ni los colores financieros.
4. **El ámbar es escaso:** destello del logo, hito de meta o celebración. No es color de botones ni de alertas comunes.
5. **Deuda = violeta, no rojo.** Rojo es gasto; deuda es una obligación, no una pérdida. «Debo» y «me deben» comparten el violeta y se distinguen por el ícono (flecha saliente o entrante).
6. Todo par de texto y fondo cumple **WCAG AA** (4,5:1 texto normal, 3:1 texto grande y componentes).

## Escala primaria (azul Pulso)

| Paso | Hex | Uso |
|---|---|---|
| 50 | `#EEF3FF` | Fondos suaves |
| 100 | `#DCE6FF` | Chip seleccionado, ícono temático claro |
| 200 | `#B9CCFF` | Bordes de foco suaves, rellenos de progreso |
| 300 | `#A9BDFF` | Botón primario en oscuro, placa del logo sobre oscuro |
| 400 | `#7C9BFF` | Enlaces y acentos en oscuro |
| 500 | `#3A62F5` | Ilustración, gráficos |
| **600** | **`#2A4BE0`** | **Primario: botones, tarjeta de saldo, logo** |
| 700 | `#2139B8` | Presionado, enlaces en claro |
| 800 | `#1D3194` | Ícono temático sobre claro |
| 900 | `#1B2C75` | Texto sobre 100, wordmark en claro |
| 950 | `#121B47` | Texto sobre el botón primario en oscuro |

## Neutros

| Rol | Claro | Oscuro |
|---|---|---|
| Fondo | `#F7F8FB` | `#090C14` |
| Superficie | `#FFFFFF` | `#131A28` |
| Texto | `#0F1420` | `#ECEFF5` |
| Texto secundario | `#535C6B` | `#A3ADBD` |

El oscuro es azul tinta, no negro puro. Las superficies son planas con capas tonales (la elevación se expresa con un tono más claro, no con sombra).

## Financiero (fijo)

Valores de la app actual, conservados por decisión (ADR 0002, punto 1). Se miden en los pares de abajo.

| Significado | Claro | Oscuro | Siempre con |
|---|---|---|---|
| Ingreso | `#15803D` | `#4ADE80` | signo `+` |
| Gasto | `#DC2626` | `#F87171` | signo `−` |
| Deuda | `#7C3AED` | `#A78BFA` | flecha de dirección |
| Alerta | `#B45309` | `#FBBF24` | ícono de alerta |
| Éxito / info | `#0E7490` | `#22D3EE` | ícono |

## Contraste

Medido con la fórmula WCAG 2.x en [`direcciones/contraste.js`](direcciones/contraste.js); resultado completo en [`contraste-resultado.txt`](direcciones/contraste-resultado.txt), sección C: **0 fallas** con mínimo 4,5:1. Recortes de la dirección C:

| Par | Claro | Oscuro |
|---|---|---|
| Texto / fondo | 17,33 | 16,97 |
| Texto secundario / fondo | 6,36 | 8,63 |
| Ingreso / fondo | 4,72 | 11,22 |
| Gasto / fondo | 4,55 | 7,07 |
| Deuda / fondo | 5,37 | 7,18 |
| Alerta / fondo | 4,73 | 11,71 |
| Ingreso / superficie | 5,02 | 9,99 |
| Gasto / superficie | 4,83 | 6,29 |
| Enlace primario / superficie | 6,60 | 6,62 |
| Blanco / primario 600 (botón, tarjeta) | 6,60 | |
| Texto 900 / primario 100 (chip) | 10,10 | |
| Texto oscuro / primario 300 (botón oscuro) | | 6,86 |

Gasto e ingreso sobre el fondo claro quedan cerca del mínimo (4,55 y 4,72): no se aclaran ni se usan con transparencia.

## Color dinámico (Material You)

- **Opcional**, apagado por defecto y con ajuste en Perfil.
- Solo alimenta fondos, superficies y acentos neutros. El primario de marca, el logo y los cuatro colores financieros se quedan como están.
- Si un color dinámico deja un par debajo de AA, se ignora ese color y se usa el neutro de la marca.

## Categorías

Las categorías (Mercado, Transporte, Salud, etc.) usan una paleta propia **que no compite con el financiero**: sin rojo, sin verde, sin violeta ni ámbar. Se proponen tonos medios de azul-cian, turquesa, rosa, naranja quemado, gris azulado y similares, siempre con el nombre y el ícono visibles (el color de categoría nunca es la única pista). La paleta definitiva sale de #60 y se verifica contra AA.
