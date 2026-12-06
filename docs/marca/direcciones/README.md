# Direcciones de identidad — para elegir (#58)

Hay tres maneras de hacer evolucionar la marca Vaulto. Las tres conservan el nombre, el azul tinta como color de marca, el ámbar como acento escaso y los colores financieros fijos (ingreso, gasto, deuda y alerta), según el [ADR 0002](../../decisiones/0002-diseno-fase-d.md).

- **Página visual:** [`index.html`](index.html), las tres lado a lado. Ábrela en un navegador; las fuentes se cargan desde Google Fonts. Captura en [`vista-previa.webp`](vista-previa.webp).
- **Contraste:** [`contraste.js`](contraste.js) verifica con la fórmula WCAG 2.x 93 pares de texto y fondo: texto, texto secundario y los cuatro colores financieros sobre fondo y superficie en claro y oscuro, más botones y chips. Resultado: [`contraste-resultado.txt`](contraste-resultado.txt), 0 fallas con mínimo 4,5:1.
- **Datos de muestra:** sintéticos y en COP (`$ 4.832.500`, «Ana», «Laura»). No hay datos reales.

## Comparación

| | A · Continuidad | B · Tinta | C · Pulso |
|---|---|---|---|
| Idea | La bóveda de hoy, afinada | Sobria y editorial, un libro de cuentas | Expresiva: el dinero baja y se recupera |
| Isotipo | «V» en una bóveda cuadrada con destello ámbar (casi igual al actual) | «V» dentro del dial de una bóveda, punto ámbar arriba | «V» asimétrica que sube más alto, con el destello en la punta |
| Wordmark | Vaulto · Manrope 700 | Vaulto · Source Serif 4 700 | vaulto (minúsculas) · Space Grotesk 700 |
| Texto | Inter | Instrument Sans | Plus Jakarta Sans |
| Cifras | Manrope 800, tabulares | Source Serif 4 700, tabulares | Space Grotesk 700, tabulares |
| Primario | `#2563EB` (el actual) | `#284B8F` (tinta profunda) | `#2A4BE0` (más vivo) |
| Radios | 8 · 12 · 16 · 24 | 4 · 8 · 10 · 14 | 10 · 16 · 22 · 30, botones en píldora |
| Superficies | Sombra fría y baja | Líneas finas, sin sombra | Planas, con capas tonales |
| Cambio de código | Mínimo: se conservan Inter y casi todos los tokens | Medio: fuentes nuevas y radios más pequeños | Alto: fuentes nuevas, radios y formas nuevos |
| Riesgo | Poca diferencia visible con hoy | Las cifras en serif pueden sentirse menos «app» | La «V» puede leerse como un ✓ (casilla marcada) |

## Recomendación

**C · Pulso** si la prioridad es una identidad propia y moderna para Android 17. Es la que mejor acompaña el motion expresivo y la captura automática de F2. Antes de cerrarla conviene probar si su «V» se confunde con un ✓.

**A · Continuidad** si se prefiere cambiar poco y llegar antes al rediseño de pantallas.

## Puerta

edav elige una dirección (o una mezcla, por ejemplo el isotipo de una con la tipografía de otra). La elección se registra en el ADR 0002 con fecha y desbloquea #59 (manual) y #60 (tokens v2).
