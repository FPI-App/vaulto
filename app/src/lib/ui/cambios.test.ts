import { describe, expect, it } from 'vitest'

import { hayCambios } from './cambios'

describe('hayCambios', () => {
  it('sin diferencias no hay cambios', () => {
    expect(hayCambios({ monto: '', nota: null }, { monto: '', nota: null })).toBe(false)
  })
  it('un monto escrito es un cambio', () => {
    expect(hayCambios({ monto: '5000' }, { monto: '' })).toBe(true)
  })
  it('null, undefined y vacío cuentan igual; los espacios no son cambio', () => {
    expect(hayCambios({ nota: '  ', banco: undefined }, { nota: null, banco: '' })).toBe(false)
  })
  it('detecta claves que solo existen en un lado', () => {
    expect(hayCambios({ a: 'x' }, {})).toBe(true)
    expect(hayCambios({}, { a: 'x' })).toBe(true)
  })
  it('compara números y booleanos', () => {
    expect(hayCambios({ n: 1, b: true }, { n: 1, b: true })).toBe(false)
    expect(hayCambios({ n: 2 }, { n: 1 })).toBe(true)
    expect(hayCambios({ b: false }, { b: true })).toBe(true)
  })
})
