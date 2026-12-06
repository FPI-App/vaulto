# Tipografía

> Origen: Plus Jakarta Sans y Space Grotesk son la dirección C (ADR 0002). Reemplazan a Inter, que usa la app hoy (`app/src/theme/tokens.ts`).

## Familias

| Uso | Familia | Pesos |
|---|---|---|
| Texto (títulos, cuerpo, etiquetas) | **Plus Jakarta Sans** | 400, 500, 600, 700 |
| Cifras (montos, saldos) y wordmark | **Space Grotesk** | 700 (y 500 para cifras secundarias, **Propuesto**) |

Android no sintetiza pesos: cada peso es una familia cargada (como hoy con `Inter_400Regular`, etc.). Máximo 3 pesos por pantalla. Nada crítico por debajo de 12 sp.

## Escala (Propuesto, se fija en #60)

La escala v1 se conserva como punto de partida; #60 la ajusta a las fuentes nuevas.

| Estilo | Tamaño / interlínea | Uso |
|---|---|---|
| display | 34 / 40 | Saldo principal (Space Grotesk) |
| h1 | 28 / 34 | Título de pantalla |
| h2 | 22 / 28 | Sección |
| h3 | 18 / 24 | Título de tarjeta |
| bodyLg | 16 / 24 | Texto principal |
| body | 14 / 20 | Texto secundario |
| label | 13 / 16 | Etiquetas y botones |
| caption | 12 / 16 | Notas |

En la auditoría hay medidas sueltas (38, 52, 56, 68) fuera de escala; #60 las absorbe en los tokens.

## Cifras en COP

- **Formato:** `$ 1.250.000`: símbolo, espacio, punto de miles y **sin centavos** en pesos. Lo da `formatCOP` y lo usa el componente `Amount`.
- **Signo explícito** en ingreso y gasto: `+ $ 3.900.000` y `− $ 86.400` (con el signo menos «−», no un guion).
- **Dígitos tabulares** siempre, para que los montos alineen en columnas.
- **Entrada de montos** sin separador decimal: la persona escribe `86400` y se ve `$ 86.400` (#64).
- **Cifras largas.** Debe caber `$ 999.999.999` (13 caracteres) en la tarjeta más estrecha. Regla: una línea, sin cortar; si no cabe, la fuente se reduce hasta un 70 % del tamaño base (`adjustsFontSizeToFit`; en web `Amount` ya lo calcula). Si aun así no cabe, se pasa a forma abreviada solo en tarjetas pequeñas: `$ 999,9 M`, y el detalle muestra la cifra completa.
- **Otras monedas** se muestran con 2 decimales, según `formatCOP`.

## Fuente grande

- Se respeta el tamaño de fuente del sistema. Hay tope: `maxFontSizeMultiplier` de 1,5 en cifras de tarjetas y de 2,0 en el resto, de modo que con fuente al **200 %** nada se corte ni se superponga (se prueba en #70).
- Las filas crecen en alto en vez de truncar; los textos largos pasan a dos líneas.
- Los botones y objetivos táctiles conservan 48 dp como mínimo aunque la fuente sea grande.
