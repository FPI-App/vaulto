import { beforeEach, describe, expect, it } from 'vitest'

import { desplazamiento, escala } from '@/theme/motion'

import { calcularEntradaOrigen, consumirOrigen, registrarOrigen, VIGENCIA_ORIGEN_MS } from './origen'

const ventana = { width: 400, height: 800 }

describe('entrada desde el origen', () => {
  beforeEach(() => {
    consumirOrigen()
  })

  it('consume el rect una sola vez', () => {
    registrarOrigen({ x: 0, y: 0, width: 10, height: 10 }, 1000)
    expect(consumirOrigen(1100)).not.toBeNull()
    expect(consumirOrigen(1100)).toBeNull()
  })

  it('descarta un rect vencido', () => {
    registrarOrigen({ x: 0, y: 0, width: 10, height: 10 }, 1000)
    expect(consumirOrigen(1000 + VIGENCIA_ORIGEN_MS + 1)).toBeNull()
  })

  it('nace del punto del origen con traslación acotada y escala ≥ 0.9', () => {
    const abajo = calcularEntradaOrigen({ x: 16, y: 700, width: 368, height: 100 }, ventana, false)
    expect(abajo.desdeY).toBeGreaterThan(0)
    expect(abajo.desdeY).toBeLessThanOrEqual(desplazamiento.largo)
    expect(abajo.escalaInicial).toBeGreaterThanOrEqual(escala.minimaEntrada)
    const arriba = calcularEntradaOrigen({ x: 16, y: 0, width: 368, height: 100 }, ventana, false)
    expect(arriba.desdeY).toBeLessThan(0)
    expect(arriba.origenY).toBe('6%')
  })

  it('con reducción no traslada ni escala', () => {
    const e = calcularEntradaOrigen({ x: 16, y: 700, width: 368, height: 100 }, ventana, true)
    expect(e.desdeY).toBe(0)
    expect(e.escalaInicial).toBe(1)
  })
})
