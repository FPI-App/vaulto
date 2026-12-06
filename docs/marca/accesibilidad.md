# Accesibilidad mínima

Obligatoria para todas las pantallas (ADR 0002, punto 8; verificación en #70).

## Reglas

- **Contraste AA** en todo par de texto y fondo: 4,5:1 texto normal, 3:1 texto grande y componentes de interfaz. Se mide con [`contraste.js`](direcciones/contraste.js) (ver [color.md](color.md)).
- **Color nunca solo:** signo o ícono acompañan al color financiero.
- **Objetivos táctiles de 48 dp**; 44 dp es el mínimo absoluto y solo en casos justificados (hoy el `SegmentedControl` mide 40 y se corrige en #64). Entre objetivos, al menos 8 dp de separación.
- **Etiquetas y roles:** todo control tiene `accessibilityLabel` y `accessibilityRole`; los íconos decorativos se ocultan; los campos tienen etiqueta propia, no solo placeholder. Los estados (seleccionado, deshabilitado, cargando) se anuncian.
- **Fuente grande:** se usa con la fuente al 200 % sin cortar ni superponer ([tipografia.md](tipografia.md)).
- **Reducir movimiento:** solo fundidos ([motion.md](motion.md#reducir-movimiento)).
- **Orden de foco** igual al orden visual; la hoja modal atrapa el foco y lo devuelve al cerrar.
- **Equivalentes a los gestos:** todo lo que se hace deslizando o arrastrando tiene un botón o menú.

## Lectura de montos

El lector de pantalla debe decir el monto como una persona, no dígito a dígito ni con símbolos.

| Pantalla | El lector dice |
|---|---|
| `− $ 86.400` (gasto) | «menos ochenta y seis mil cuatrocientos pesos» |
| `+ $ 3.900.000` (ingreso) | «más tres millones novecientos mil pesos» |
| `$ 4.832.500` (saldo) | «cuatro millones ochocientos treinta y dos mil quinientos pesos» |

Hoy `Amount` no define etiqueta accesible (**Confirmado** en `app/src/components/Amount.tsx`); se agrega en #64 y se combina con la categoría o la cuenta en la fila: «Mercado, menos ochenta y seis mil cuatrocientos pesos, hoy». Durante un conteo animado, se anuncia solo el valor final.

## Qué se prueba (#70)

TalkBack en un celular real, fuente al 200 %, reducir movimiento, modo oscuro y navegación solo con teclado o conmutador donde aplique. Lo que no se probó se declara así.
