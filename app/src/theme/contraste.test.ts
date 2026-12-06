import { describe, expect, it } from 'vitest'

import { darkTheme, lightTheme, onBrand, type Theme } from './tokens'

// Contraste WCAG 2.x de los pares semánticos de ambos temas. Texto: AA (4,5:1).
// Elementos de interfaz (foco, botón sobre fondo): 3:1.

type Rgb = [number, number, number]

function aRgb(color: string): { rgb: Rgb; alpha: number } {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)
  if (hex?.[1]) {
    const n = Number.parseInt(hex[1], 16)
    return { rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], alpha: 1 }
  }
  const rgba = /^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/.exec(color)
  if (rgba) return { rgb: [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])], alpha: Number(rgba[4]) }
  throw new Error(`Color no soportado en la prueba: ${color}`)
}

/** Compone `frente` (con alfa) sobre `fondo` opaco. */
function componer(frente: string, fondo: string): Rgb {
  const f = aRgb(frente)
  const b = aRgb(fondo).rgb
  return [0, 1, 2].map((i) => Math.round(f.rgb[i]! * f.alpha + b[i]! * (1 - f.alpha))) as Rgb
}

function luminancia([r, g, b]: Rgb): number {
  const [lr, lg, lb] = [r, g, b].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as Rgb
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
}

function contraste(frente: string, fondo: string): number {
  const base = aRgb(fondo).rgb
  const a = luminancia(componer(frente, fondo))
  const b = luminancia(base)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

const TEXTO = 4.5
const INTERFAZ = 3

function pares(t: Theme): [string, string, string, number][] {
  const c = t.colors
  const lista: [string, string, string, number][] = []
  for (const fondo of ['bg', 'surface', 'surface2'] as const) {
    lista.push([`text/${fondo}`, c.text, c[fondo], TEXTO])
    lista.push([`textMuted/${fondo}`, c.textMuted, c[fondo], TEXTO])
    lista.push([`link/${fondo}`, c.link, c[fondo], TEXTO])
  }
  for (const fondo of ['bg', 'surface'] as const) {
    for (const [nombre, valor] of Object.entries(c.financial)) {
      lista.push([`financial.${nombre}/${fondo}`, valor, c[fondo], TEXTO])
    }
    lista.push([`focus/${fondo}`, c.focus, c[fondo], INTERFAZ])
    lista.push([`primary/${fondo} (botón)`, c.primary, c[fondo], INTERFAZ])
  }
  lista.push(['placeholder/surface', c.placeholder, c.surface, TEXTO])
  lista.push(['onPrimary/primary', c.onPrimary, c.primary, TEXTO])
  lista.push(['onPrimary/primaryPressed', c.onPrimary, c.primaryPressed, TEXTO])
  lista.push(['onSecondary/secondary', c.onSecondary, c.secondary, TEXTO])
  lista.push(['brandSoftText/brandSoft', c.brandSoftText, c.brandSoft, TEXTO])
  lista.push(['dangerText/surface', c.dangerText, c.surface, TEXTO])
  // Texto secundario de la tarjeta de saldo: onPrimary al 96 % sobre el degradado.
  for (const extremo of ['primary', 'primaryPressed'] as const) {
    const fusionado = `#${componer('rgba(255,255,255,0.96)', c[extremo]).map((v) => v.toString(16).padStart(2, '0')).join('')}`
    lista.push([`onPrimary96/${extremo}`, fusionado, c[extremo], TEXTO])
  }
  return lista
}

describe.each([
  ['claro', lightTheme],
  ['oscuro', darkTheme],
])('contraste del tema %s', (_nombre, tema) => {
  it.each(pares(tema))('%s', (_par, frente, fondo, minimo) => {
    expect(contraste(frente, fondo)).toBeGreaterThanOrEqual(minimo)
  })

  it('dangerText/dangerSoft cumple AA compuesto sobre la superficie', () => {
    const fondo = componer(tema.colors.dangerSoft, tema.colors.surface)
    const fondoHex = `#${fondo.map((v) => v.toString(16).padStart(2, '0')).join('')}`
    expect(contraste(tema.colors.dangerText, fondoHex)).toBeGreaterThanOrEqual(TEXTO)
  })
})

describe('invariantes', () => {
  it('el color financiero es fijo por modo y distinto del primario', () => {
    expect(lightTheme.colors.financial.income).toBe('#15803D')
    expect(darkTheme.colors.financial.income).toBe('#4ADE80')
    expect(lightTheme.colors.financial.debt).not.toBe(lightTheme.colors.financial.expense)
  })

  it('el blanco sobre marca sigue siendo blanco', () => {
    expect(onBrand.text).toBe('#FFFFFF')
  })

  it('los controles táctiles respetan 44 px o más', () => {
    const c = lightTheme.component
    for (const alto of [c.button.heightMd, c.button.heightLg, c.field.minHeight, c.segmented.minHeight, c.iconButton.size]) {
      expect(alto).toBeGreaterThanOrEqual(lightTheme.layout.minTouchTarget)
    }
    expect(c.segmented.minHeight).toBeGreaterThanOrEqual(48)
  })
})
