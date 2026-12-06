# Motion y microinteracciones

> Origen: pedido explícito de edav en el ADR 0002 («mejorar a fondo la sensación de la app, desde lo micro»). Del BRANDBOOK v0.1 se conservan: respetar reducir movimiento, una cosa a la vez, el count-up una vez por sesión, escala 0,97 al presionar y celebración contenida. Cambia lo que la Fase D define: springs en vez de curvas fijas y duraciones más cortas.
>
> Los **valores exactos de los springs** (rigidez, amortiguación, masa) y las duraciones definitivas **se fijan en #61**. Aquí van los criterios y el catálogo; los números de las tablas son el objetivo de diseño (**Propuesto**).

## Principios

1. **Con propósito.** Cada animación dice algo: qué pasó, de dónde viene, a dónde fue. Si no comunica, se quita.
2. **Causa → efecto.** El movimiento nace del gesto o de la acción de la persona: el toque produce la respuesta justo ahí.
3. **Menos de 400 ms.** Nada dura más. Las celebraciones y el splash son las únicas excepciones breves y se acotan abajo.
4. **Tres springs**, no uno por componente:

| Spring | Carácter | Cuándo |
|---|---|---|
| Suave | Se asienta sin rebote | Cambios de contenido, listas, fundidos de posición |
| Expresivo | Un rebote leve | Hojas, FAB, check de éxito, celebración |
| Firme | Rápido y seco | Presionar, conmutadores, umbrales |

5. **Salida del 60 al 70 % de la entrada.** Lo que se va lo hace más rápido de lo que llegó (entrada 280 ms, salida 180 ms).
6. **Interrumpible.** Cualquier animación se puede cortar con un gesto o un toque y reorienta desde el estado actual, sin esperar a terminar.
7. **Nada crece desde escala 0.** Las cosas aparecen desde una escala de 0,9 o más, con opacidad, o desde su origen (la fila, el botón).
8. **Sin bucles**, salvo el indicador de carga (skeleton). Nada pulsa para llamar la atención.
9. **Una cosa se mueve a la vez** en lo posible; si hay varias, se escalonan 30 a 50 ms.
10. **Solo opacidad y transformaciones** (posición, escala); no se animan alto, ancho ni blur, para mantener 60 fps en Android de gama media.
11. **Reducir movimiento**: ver la última sección.

## Catálogo de microinteracciones

Cada una indica qué dice, cómo se mueve y qué la acompaña (háptico, ver [haptics.md](haptics.md)).

### Splash animado

La V del isotipo **se traza** (el trazo avanza de la punta izquierda a la derecha subiendo) y al llegar arriba **aparece el destello ámbar** con un leve crecimiento desde escala 0,9. Luego el isotipo se asienta y la pantalla de inicio entra. ~700 ms en total, la única excepción a los 400 ms, y solo en arranque en frío. Si la app ya está lista antes, se corta al terminar el trazo. Continúa el splash del sistema de Android (#63) sin salto: mismo fondo y misma posición.

### Skeletons

Bloques con la forma del contenido real y un **brillo suave** que cruza de izquierda a derecha (1,2 s por pasada, sin retorno brusco). Al llegar los datos, el skeleton se desvanece (150 ms) y el contenido entra con fundido y 8 dp de subida, **sin saltos de diseño**: los bloques ya ocupan el espacio final. Es el único bucle permitido.

### Presionar

Botones, tarjetas y filas: escala **0,97** con spring firme y un leve oscurecimiento; se suelta con spring suave. Si el dedo se sale, vuelve sin disparar la acción. Háptico ligero solo en acciones principales.

### Transición compartida tarjeta → detalle

La tarjeta (cuenta, deuda, movimiento) **se expande hasta ser la pantalla de detalle**: el saldo y el nombre viajan a su lugar y el resto del contenido aparece con fundido. Spring suave, ~320 ms. Al volver, el camino inverso (≈ 200 ms).

### Hojas modales

Agregar, filtrar y confirmar usan hojas desde abajo. Entrada con spring expresivo (~280 ms), fondo que se oscurece al 40 %; se cierran arrastrando hacia abajo o con el gesto atrás. La hoja acompaña al dedo y, al soltar, decide por velocidad y distancia. El FAB «Registrar» se transforma en la hoja (continuidad espacial).

### Gesto atrás con vista previa

Compatible con el atrás predictivo de Android 17: al deslizar desde el borde, la pantalla actual se reduce y se desplaza mostrando la anterior debajo. Al confirmar, se completa; al soltar sin llegar, vuelve. Háptico en el inicio del gesto.

### Deslizar para acciones

En filas de movimientos y deudas: deslizar a un lado muestra una acción (Archivar, Eliminar o Abonar) con ícono y color. Hay un **umbral**: antes se ve la pista, al cruzarlo el ícono cambia de estado, hay háptico (Segment_Tick) y al soltar se ejecuta; si no lo cruza, la fila vuelve. Toda acción deslizada tiene equivalente accesible (menú de la fila). Eliminar y archivar muestran el snackbar con **Deshacer**.

### Pull-to-refresh propio

Reemplaza el indicador por defecto: el isotipo aparece al jalar, la V se va trazando según la distancia y, al soltar pasado el umbral, el destello gira una vez y queda en carga hasta terminar la sincronización; al terminar, fundido y un «Datos al día» discreto. Cancelable.

### Conteo de cifras

Cuando cambia un saldo, las cifras **cuentan** del valor anterior al nuevo (~400 ms, spring suave, dígitos tabulares para que no salten). Al abrir la app, el saldo cuenta **una vez por sesión**, no en cada recarga. No cuentan las cifras de listas largas. Si un lector de pantalla está activo, se anuncia solo el valor final.

### Check de éxito al guardar

Al guardar un movimiento, el botón se convierte en un círculo con **check de Lucide** que se traza (~250 ms, spring expresivo) y luego la hoja se cierra. El nuevo movimiento entra a la lista con 8 dp de subida y un destello breve en su color financiero. No se usa la V del isotipo como check.

### Snackbar con Deshacer

Sube desde el borde inferior (sobre la barra de pestañas) con spring suave, 4 a 6 s visible, se desliza hacia afuera al descartarlo. Si cambia una acción (otra confirmación), la nueva reemplaza a la anterior sin apilarse. Al tocar **Deshacer**, el cambio se revierte con la animación inversa de la fila (vuelve a su sitio).

### Celebración breve al saldar deuda

La única «fiesta» de la app. Al llegar la deuda a $ 0: el check se traza, el monto pasa a $ 0 con conteo y el **destello ámbar** hace una vez un anillo suave que se expande y se desvanece; mensaje corto («Deuda con Laura saldada»). Máximo 800 ms, sin confeti a pantalla completa, sin sonido. Háptico Confirm.

### Cambio de pestaña

Fundido cruzado con un desplazamiento de 8 dp en la dirección de la pestaña (sin voltear ni efectos 3D). El ícono activo hace un rebote mínimo (escala 1,0 a 1,08 y vuelta) y la etiqueta cambia de peso. Háptico de selección.

## Reducir movimiento

Si el sistema pide «reducir movimiento» (o la persona lo apaga en el ajuste de Perfil, #61):

- Las transiciones de pantalla, hojas y pestañas pasan a **fundidos** de 100 a 150 ms.
- Desaparecen: springs con rebote, transición compartida, conteo (se muestra la cifra final), trazo de la V (aparece completa), celebración (solo el check) y el brillo del skeleton (bloques fijos).
- El feedback de presionar se queda como cambio de tono, sin escala.
- Los hápticos siguen su propio ajuste ([haptics.md](haptics.md)).

## Cómo se verifica

Cada animación nueva se prueba en un celular real de gama media, con reducir movimiento activado y desactivado, y con fuente al 200 % (#70). Criterio de aceptación de #61, #64, #65 y #70.
