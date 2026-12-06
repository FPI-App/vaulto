import { describe, expect, it } from 'vitest'

import {
  DURACION_MAXIMA,
  desplazamiento,
  duracionRealSpring,
  duracionSalida,
  escala,
  springs,
  timings,
} from '@/theme/motion'

import {
  configSpring,
  configTiming,
  desplazar,
  duracionRealConfig,
  escalar,
  fotogramasCifra,
  resolverReduccion,
  retrasoEscalonado,
} from './config'

describe('tokens de motion', () => {
  it.each(Object.entries(springs))('el spring %s dura ≤ 400 ms reales (1,5 × duration)', (_nombre, config) => {
    expect(duracionRealSpring(config.duration)).toBeLessThanOrEqual(DURACION_MAXIMA)
    expect(config.duration * 1.5).toBeLessThanOrEqual(DURACION_MAXIMA)
  })

  it('suave no rebota y expresivo rebota levemente', () => {
    expect(springs.suave.dampingRatio).toBe(1)
    expect(springs.expresivo.dampingRatio).toBeGreaterThan(0.7)
    expect(springs.expresivo.dampingRatio).toBeLessThan(0.8)
    expect(springs.firme.dampingRatio).toBeGreaterThan(springs.expresivo.dampingRatio)
    expect(springs.firme.dampingRatio).toBeLessThan(1)
  })

  it('los timings son ascendentes y ≤ 400 ms', () => {
    expect(timings.rapida).toBeLessThan(timings.base)
    expect(timings.base).toBeLessThan(timings.lenta)
    expect(timings.lenta).toBeLessThanOrEqual(DURACION_MAXIMA)
  })

  it('la salida dura entre 60 y 70 % de la entrada', () => {
    for (const entrada of [timings.rapida, timings.base, timings.lenta, 400]) {
      const proporcion = duracionSalida(entrada) / entrada
      expect(proporcion).toBeGreaterThanOrEqual(0.6)
      expect(proporcion).toBeLessThanOrEqual(0.7)
    }
  })

  it('la escala de presionar es 0.97 y nada nace de escala 0', () => {
    expect(escala.presionar).toBe(0.97)
    expect(escala.minimaEntrada).toBeGreaterThanOrEqual(0.9)
  })
})

describe('resolución con y sin reducción', () => {
  it('reduce si lo pide el sistema o la preferencia', () => {
    expect(resolverReduccion(false, false)).toBe(false)
    expect(resolverReduccion(true, false)).toBe(true)
    expect(resolverReduccion(false, true)).toBe(true)
    expect(resolverReduccion(true, true)).toBe(true)
  })

  it('sin reducción devuelve el spring del token', () => {
    expect(configSpring('expresivo', false)).toEqual(springs.expresivo)
    expect(duracionRealConfig(configSpring('suave', false))).toBeLessThanOrEqual(DURACION_MAXIMA)
  })

  it('con reducción el spring no rebota y es breve', () => {
    for (const nombre of ['suave', 'expresivo', 'firme'] as const) {
      const config = configSpring(nombre, true)
      expect(config.dampingRatio).toBe(1)
      expect(duracionRealConfig(config)).toBeLessThanOrEqual(timings.rapida)
    }
  })

  it('el timing conserva el fundido con reducción', () => {
    expect(configTiming('base').duration).toBe(timings.base)
  })

  it('con reducción no hay traslación, escala ni retraso', () => {
    expect(desplazar('medio', true)).toBe(0)
    expect(desplazar('medio', false)).toBe(desplazamiento.medio)
    expect(desplazar(10, false)).toBe(10)
    expect(escalar(0.5, true)).toBe(1)
    expect(retrasoEscalonado(3, true)).toBe(0)
  })

  it('escalar nunca baja de 0.9', () => {
    expect(escalar(0, false)).toBe(escala.minimaEntrada)
    expect(escalar(0.95, false)).toBe(0.95)
    expect(escalar(1.4, false)).toBe(1)
  })
})

describe('escalonado', () => {
  it('crece por paso y se detiene tras seis elementos', () => {
    expect(retrasoEscalonado(0, false)).toBe(0)
    expect(retrasoEscalonado(1, false)).toBe(40)
    expect(retrasoEscalonado(5, false)).toBe(200)
    expect(retrasoEscalonado(6, false)).toBe(200)
    expect(retrasoEscalonado(40, false)).toBe(200)
  })
})

describe('fotogramas de cifra', () => {
  it('empieza en el valor previo y termina exacto en el nuevo', () => {
    const f = fotogramasCifra(1000, 5000)
    expect(f[0]).toBe(1000)
    expect(f.at(-1)).toBe(5000)
  })

  it('es monótono y no se pasa del destino', () => {
    const f = fotogramasCifra(0, 1234567)
    for (let i = 1; i < f.length; i++) expect(f[i]!).toBeGreaterThanOrEqual(f[i - 1]!)
    expect(Math.max(...f)).toBe(1234567)
  })

  it('funciona hacia abajo', () => {
    const f = fotogramasCifra(900, 100)
    for (let i = 1; i < f.length; i++) expect(f[i]!).toBeLessThanOrEqual(f[i - 1]!)
    expect(f.at(-1)).toBe(100)
  })
})
