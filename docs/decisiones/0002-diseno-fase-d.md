# ADR 0002 — Lenguaje de diseño y marca de la Fase D

**Estado:** Aceptada el 2026-12-06 (dirección C · Pulso). El prototipo sigue pendiente de aprobación en #65 · **Fecha:** 2026-12-06 · **Decisor:** edav

## Contexto

Vaulto deja de ser un proyecto de clase y pasa a uso diario en Colombia, con COP como moneda principal (`docs/ROADMAP.md`). La [auditoría del 2026-12-06](../marca/auditoria-2026-12-06/README.md) encontró una base sólida en dinero y color: formato COP, dígitos tabulares, signo además del color y deuda en violeta. También encontró una identidad incompleta: sin ícono, splash ni manual de marca. Faltan feedback, estados de carga y error, motion y hápticos, y la navegación es inconsistente.

Las decisiones de rumbo se tomaron con edav el 2026-12-06 (ver ROADMAP). Este ADR las fija como reglas de diseño.

## Decisión

1. **Marca que evoluciona, no rebrand.** Se conservan el nombre Vaulto, la esencia (bóveda, calma, control) y el color financiero. Cambian el isotipo, la tipografía y la escala de color, según la dirección elegida en #58.
2. **Lenguaje propio que respeta la plataforma.** Las formas y los componentes son de Vaulto, pero el comportamiento es de Android 17: borde a borde, gesto atrás con vista previa, ícono temático (capa monocromo) y splash del sistema (#63).
3. **Color.** El azul de marca es fijo. Material You es opcional, solo para superficies y acentos neutros. **Ingreso, gasto, deuda y alerta nunca cambian** con el color dinámico ni con el tema. La paleta de categorías excluye los tonos semánticos (#60).
4. **COP primero.** Las cifras son enteras, con punto de miles (`$ 1.250.000`) y dígitos tabulares. La tipografía de cifras debe aguantar `$ 999.999.999` en la tarjeta más estrecha. El monto se ingresa sin separador decimal (#64).
5. **Motion expresivo con propósito.** Se usan springs o curvas de salida y nada dura más de 400 ms. Cada animación comunica causa y efecto (registrar, deshacer, navegar). Todo respeta «reducir movimiento» y existe un ajuste para apagarlo (#61).
6. **Hápticos semánticos**: confirmación, error, umbral y deshacer, con un ajuste para apagarlos (#62).
7. **Feedback obligatorio.** Toda acción que cambia dinero confirma con un snackbar que ofrece Deshacer cuando aplica. Las cargas usan skeleton y los errores muestran un mensaje humano con una acción, nunca `String(e)` (#64).
8. **Accesibilidad mínima obligatoria**: WCAG AA en todo par de texto y fondo, objetivos de 48 dp (44 como mínimo absoluto), etiquetas y roles, lectura correcta de montos y uso con fuente al 200 % (#70).
9. **Fuente de verdad.** El manual vive en `docs/marca/` con una página visual. Los tokens del código derivan de él (#59, #60). Se retira la referencia a `.github/branding/BRAND.md`, que no existe.

## Dirección elegida (2026-12-06)

edav eligió **C · Pulso** ([comparación](../marca/direcciones/README.md)):
- **Isotipo:** «V» asimétrica que sube más alto, con el destello ámbar en la punta.
- **Wordmark:** `vaulto` en minúsculas, Space Grotesk 700.
- **Tipografía:** Plus Jakarta Sans para el texto y Space Grotesk para las cifras, con dígitos tabulares.
- **Color:** primario `#2A4BE0`.
- **Formas:** radios de 10, 16, 22 y 30, botones en píldora y superficies planas con capas tonales.

Riesgo a validar en #59 y #65: que la «V» no se lea como un ✓.

**Énfasis pedido por edav:** el rediseño mejora a fondo la sensación de la app, desde lo micro:
- Pantallas y estados de carga: splash animado, skeletons con brillo y transición del contenido sin saltos.
- Transiciones entre pantallas: elemento compartido, gesto atrás con vista previa y modales tipo hoja.
- Interacciones: feedback al presionar, deslizar para acciones, pull-to-refresh propio y Deshacer.
- Microanimaciones: conteo de cifras, cambios de saldo, checks de éxito, estados vacíos con vida y transición de pestañas.

Todo con springs de menos de 400 ms, hápticos acordes y respeto de «reducir movimiento». Es criterio de aceptación de #61, #64, #65 y #70.

## Alternativas descartadas

- **Material 3 puro.** Es rápido, pero la app se vería genérica, y el color dinámico rompería el color financiero.
- **Rebrand completo.** Implica perder el reconocimiento del nombre y del azul sin una razón de producto.
- **Mantener el diseño actual y solo corregir bugs.** No resuelve la falta de identidad ni de feedback, que la captura automática de F2 necesita (snackbar Deshacer y widgets).

## Consecuencias

- (+) Un solo criterio para las 21 pantallas y para F2 (widgets, notificaciones y Deshacer).
- (+) El dinero se lee igual en cualquier tema, con cualquier color dinámico y para personas con daltonismo.
- (−) Más trabajo de plataforma (ícono adaptativo, predictive back) y nuevas dependencias (`expo-haptics` y posiblemente fuentes).
- (−) Rediseñar todas las pantallas toca casi toda la UI y requiere QA visual en el dispositivo (#70).

## Pendiente para aceptar

- [x] edav elige la dirección de identidad en #58: C · Pulso, el 2026-12-06.
- [ ] edav aprueba el prototipo en #65.
