import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  CLAVE_PREFERENCIAS,
  PREFERENCIAS_POR_DEFECTO,
  cargarPreferencias,
  guardarPreferencia,
  normalizarPreferencias,
  reiniciarPreferenciasParaPruebas,
} from './preferencias'

const almacen = new Map<string, string>()

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (clave: string) => almacen.get(clave) ?? null),
    setItem: vi.fn(async (clave: string, valor: string) => {
      almacen.set(clave, valor)
    }),
  },
}))

describe('normalizarPreferencias', () => {
  it('devuelve los valores por defecto ante datos inválidos', () => {
    expect(normalizarPreferencias(null)).toEqual(PREFERENCIAS_POR_DEFECTO)
    expect(normalizarPreferencias('x')).toEqual(PREFERENCIAS_POR_DEFECTO)
    expect(normalizarPreferencias({ colorDinamico: 'sí' })).toEqual(PREFERENCIAS_POR_DEFECTO)
  })

  it('conserva valores válidos e ignora claves desconocidas', () => {
    expect(normalizarPreferencias({ colorDinamico: true, otra: 1 })).toEqual({ ...PREFERENCIAS_POR_DEFECTO, colorDinamico: true })
  })

  it('el color dinámico está apagado por defecto', () => {
    expect(PREFERENCIAS_POR_DEFECTO.colorDinamico).toBe(false)
    expect(PREFERENCIAS_POR_DEFECTO.vibracion).toBe(true)
    expect(PREFERENCIAS_POR_DEFECTO.reducirAnimaciones).toBe(false)
  })
})

describe('persistencia', () => {
  beforeEach(() => {
    almacen.clear()
    reiniciarPreferenciasParaPruebas()
  })

  it('guarda y vuelve a leer una preferencia', async () => {
    await guardarPreferencia('colorDinamico', true)
    expect(JSON.parse(almacen.get(CLAVE_PREFERENCIAS) ?? '{}')).toEqual({ ...PREFERENCIAS_POR_DEFECTO, colorDinamico: true })

    reiniciarPreferenciasParaPruebas()
    await cargarPreferencias()
    // Tras releer, un segundo guardado conserva el valor leído.
    await guardarPreferencia('colorDinamico', true)
    expect(JSON.parse(almacen.get(CLAVE_PREFERENCIAS) ?? '{}')).toEqual({ ...PREFERENCIAS_POR_DEFECTO, colorDinamico: true })
  })

  it('un cambio hecho antes de terminar la lectura prevalece', async () => {
    almacen.set(CLAVE_PREFERENCIAS, JSON.stringify({ colorDinamico: true }))
    const carga = cargarPreferencias()
    await guardarPreferencia('colorDinamico', false)
    await carga
    expect(JSON.parse(almacen.get(CLAVE_PREFERENCIAS) ?? '{}')).toEqual({ ...PREFERENCIAS_POR_DEFECTO, colorDinamico: false })
  })
})
