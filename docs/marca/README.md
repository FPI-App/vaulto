# Manual de marca de Vaulto

Manual vivo de la identidad de Vaulto (dirección **C · Pulso**, aceptada en el [ADR 0002](../decisiones/0002-diseno-fase-d.md)). Es la fuente de verdad del diseño: los tokens del código derivan de aquí (#59, #60), no al revés. Si el código y el manual difieren, se corrige uno de los dos en el mismo PR.

## Esencia en una frase

**Tu vida financiera, en orden y a la vista.** Calma, control y confianza; con un pulso: el dinero baja y se recupera.

## Índice

| Tema | Documento |
|---|---|
| Esencia, voz y tono, glosario, copys | [voz-y-tono.md](voz-y-tono.md) |
| Logo: isotipo, wordmark, usos y prohibiciones | [logo.md](logo.md) · SVG en [`logo/`](logo/) |
| Color: escala, neutros, financiero, contrastes | [color.md](color.md) |
| Tipografía y formato de cifras COP | [tipografia.md](tipografia.md) |
| Iconografía e ilustración | [iconografia.md](iconografia.md) |
| Motion y microinteracciones | [motion.md](motion.md) |
| Hápticos | [haptics.md](haptics.md) |
| Accesibilidad mínima | [accesibilidad.md](accesibilidad.md) |
| Widgets y atajos (Fase 2, #48) | [widgets-y-atajos.md](widgets-y-atajos.md) |

## Material de apoyo

- [Auditoría UX del 2026-12-06](auditoria-2026-12-06/README.md): el punto de partida.
- [Direcciones de identidad](direcciones/README.md): las tres opciones comparadas, con [página visual](direcciones/index.html) y [contraste](direcciones/contraste-resultado.txt).

## Página visual

**Pendiente a propósito.** La página visual del manual (tokens y componentes reales) se genera **desde el código** una vez existan los tokens v2 (#60) y los componentes rediseñados (#64). Así no queda una maqueta que se desactualice ni capturas pegadas a mano. Mientras tanto, la referencia visual es la [página de direcciones](direcciones/index.html).

## Cómo leer este manual

- **Confirmado:** viene de una decisión aceptada (ADR 0002) o de un valor medido (contraste).
- **Propuesto:** lo define este manual y se valida al implementarlo (se indica la issue).
- Los ejemplos usan datos sintéticos (Ana, Laura, tarjeta *1234). El repositorio es público: nunca pegues datos ni mensajes bancarios reales.

## Origen del contenido

Se absorbió lo vigente del BRANDBOOK v0.1 (repo privado `FPI-App/docs`, junio de 2026): la esencia, la regla «el color comunica estado y dinero», «deuda = violeta» con ícono de dirección, la voz serena, el área de protección del logo y los principios de motion (reduce motion, una cosa a la vez, count-up una vez por sesión). Se reemplazó lo que la Fase D cambió: isotipo, tipografía (Inter), radios, glass y duraciones. El detalle está en cada documento.
