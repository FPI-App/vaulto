# Logo

El logo tiene dos piezas: el **isotipo** (el ícono) y el **wordmark** (el nombre). Archivos fuente en [`logo/`](logo/).

| Archivo | Uso |
|---|---|
| [`logo/isotipo.svg`](logo/isotipo.svg) | Versión a color, sobre fondos claros u oscuros |
| [`logo/isotipo-oscuro.svg`](logo/isotipo-oscuro.svg) | Versión para fondos oscuros (placa azul clara) |
| [`logo/isotipo-mono.svg`](logo/isotipo-mono.svg) | Monocromo y base del ícono temático de Android |

## Isotipo

Una **V asimétrica ascendente**: baja en un trazo corto y se recupera subiendo más alto, y en la punta lleva un **destello ámbar**. Es la idea de la dirección C · Pulso: el dinero baja y se recupera.

Geometría (cuadrícula 48 × 48):

| Elemento | Valor |
|---|---|
| Placa | rectángulo 48 × 48, esquinas `rx 17`, `#2A4BE0` |
| V | trazo `M11 19 L20.5 33 L37 10`, grosor 5,4, puntas y unión redondeadas, `#FFFFFF` |
| Destello | círculo en (37, 10), radio 3,6, `#F59E0B` |

Fuente: [`direcciones/index.html`](direcciones/index.html), dirección C.

## Wordmark

`vaulto`, **siempre en minúsculas**, Space Grotesk 700, espaciado de letras −0,03 em. Color: `#1B2C75` sobre fondo claro y `#ECEFF5` sobre oscuro. Nunca «Vaulto» ni «VAULTO» en el logo; en texto corrido sí se escribe «Vaulto».

Lockup horizontal: isotipo a la izquierda y wordmark a la derecha, con una separación igual al grosor de la V (≈ 11 % del alto del isotipo). La altura de las minúsculas del wordmark es ~45 % del alto del isotipo.

## Versiones

| Versión | Placa | V | Destello | Cuándo |
|---|---|---|---|---|
| Color | `#2A4BE0` | `#FFFFFF` | `#F59E0B` | Predeterminada: ícono, splash, encabezados |
| Sobre oscuro | `#A9BDFF` | `#121B47` | `#F59E0B` | Fondos `#090C14` y similares |
| Monocromo / temático claro | `#DCE6FF` | `#1D3194` | `#1D3194` | Ícono temático de Android, una tinta |
| Temático oscuro | `#1B2C75` | `#DCE6FF` | `#DCE6FF` | Ícono temático en modo oscuro |

En monocromo el destello toma el color de la V y se separa del trazo con un corte de 2 unidades (máscara en `isotipo-mono.svg`), para que no se funda en una mancha a tamaño de ícono. El ámbar solo existe en la versión a color.

## Área de respeto y tamaños mínimos

- **Área de respeto:** libre de otros elementos en todos los lados, igual a la altura de la V (≈ 0,5 × el alto de la placa). Es el criterio heredado del BRANDBOOK v0.1.
- **Tamaño mínimo del isotipo:** 24 dp en pantalla. Por debajo de 24 dp se pierde el destello: usa la V sola o no pongas el logo.
- **Lockup horizontal:** mínimo 96 dp de ancho (**Propuesto**; el BRANDBOOK pedía 120 px para el lockup anterior, que usaba una «V» capitalizada).
- **Ícono de la app:** respeta la zona segura del ícono adaptativo de Android (la V y el destello caben en el círculo central de 66 dp sobre 108 dp). Se entrega capa de primer plano, fondo y monocromo (#63).

## Prohibiciones

- No deformar, rotar, inclinar ni cambiar la proporción.
- **No recolorear el destello** (solo ámbar `#F59E0B`; en monocromo, el color de la V).
- No agregar sombras, brillos, bordes ni degradados al isotipo.
- No usarlo sobre fondos de bajo contraste ni sobre fotos.
- No cambiar el trazo de la V ni sumarle elementos.
- **No usar la V del isotipo ni un ✓ parecido como ícono de la interfaz.** El riesgo de la dirección C es que la V se lea como un check. Para confirmaciones usa el check de Lucide dentro de un círculo (ver [iconografía](iconografia.md)) y nunca la V ascendente. El logo vive en el splash, el encabezado, el ícono de la app y Acerca de; no en listas ni en botones de estado.
- No escribir el wordmark en mayúsculas ni con otra tipografía.

Riesgo abierto: se valida con personas reales en el prototipo (#65).

## Animación del isotipo

Splash y carga inicial: la V se traza y el destello aparece. Ver [motion.md](motion.md#splash-animado).
