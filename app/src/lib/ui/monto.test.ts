import { normalizarMontoInput } from '@vaulto/shared/domain'
import { describe, expect, it } from 'vitest'

import {
  aplicarCambio,
  digitosADecimal,
  digitosDePegado,
  formatearDigitos,
  limpiarDigitos,
  lecturaMonto,
  MAX_DIGITOS_MONTO,
  montoParaGuardar,
  separarEntradaInicial,
} from './monto'

describe('formato en vivo', () => {
  it("'1250000' -> '$ 1.250.000'", () => expect(formatearDigitos('1250000')).toBe('$ 1.250.000'))
  it('cifras cortas y vacío', () => {
    expect(formatearDigitos('5')).toBe('$ 5')
    expect(formatearDigitos('999')).toBe('$ 999')
    expect(formatearDigitos('1000')).toBe('$ 1.000')
    expect(formatearDigitos('')).toBe('')
  })
})

describe('teclear y borrar', () => {
  it('teclear dígito a dígito', () => {
    let d = ''
    for (const c of '1250000') d = aplicarCambio(d, formatearDigitos(d) + c)
    expect(d).toBe('1250000')
  })
  it('borrar el último dígito hasta vaciar', () => {
    expect(aplicarCambio('1250', '$ 1.25')).toBe('125')
    expect(aplicarCambio('5', '$ ')).toBe('')
    expect(aplicarCambio('5', '')).toBe('')
  })
  it('borrar un separador quita el último dígito en vez de atascarse', () => {
    expect(aplicarCambio('1250', '$ 1250')).toBe('125')
  })
  it('ceros a la izquierda se descartan', () => {
    expect(limpiarDigitos('0012')).toBe('12')
    expect(limpiarDigitos('000')).toBe('0')
    expect(aplicarCambio('0', '$ 05')).toBe('5')
  })
  it('ignora . y , tecleados', () => {
    expect(aplicarCambio('12', '$ 12,')).toBe('12')
    expect(aplicarCambio('12', '$ 12.')).toBe('12')
  })
})

describe('pegar', () => {
  it('texto con puntos, espacios y $', () => {
    expect(aplicarCambio('', '$ 1.250.000')).toBe('1250000')
    expect(aplicarCambio('', ' 25 000 ')).toBe('25000')
    expect(digitosDePegado('$\u00A01.250.000')).toBe('1250000')
  })
  it('descarta centavos en lugar de leerlos como pesos', () => {
    expect(digitosDePegado('1.250.000,50')).toBe('1250000')
    expect(digitosDePegado('25000.5')).toBe('25000')
    expect(digitosDePegado('1.250')).toBe('1250')
  })
  it('sin dígitos no cambia nada', () => {
    expect(digitosDePegado('abc')).toBeNull()
    expect(aplicarCambio('7', 'abcdef')).toBe('7')
  })
})

describe('límite', () => {
  it('admite 12 dígitos y rechaza el 13.º', () => {
    const doce = '9'.repeat(MAX_DIGITOS_MONTO)
    expect(aplicarCambio('9'.repeat(11), formatearDigitos('9'.repeat(11)) + '9')).toBe(doce)
    expect(aplicarCambio(doce, formatearDigitos(doce) + '9')).toBe(doce)
    expect(aplicarCambio('', '1'.repeat(13))).toBe('')
  })
})

describe('valor decimal exacto', () => {
  it('dígitos -> decimal sin float', () => {
    expect(digitosADecimal('1250000')).toBe('1250000.00')
    expect(digitosADecimal('')).toBeNull()
    expect(normalizarMontoInput('1250000')).toBe('1250000.00')
    expect(normalizarMontoInput('9'.repeat(12))).toBe(`${'9'.repeat(12)}.00`)
  })
  it('conserva los centavos de un registro existente si no se toca el monto', () => {
    expect(separarEntradaInicial('25.000,50')).toEqual({ digitos: '25000', centavos: '50' })
    expect(montoParaGuardar('25000', '25.000,50')).toBe('25000,50')
    expect(normalizarMontoInput(montoParaGuardar('25000', '25.000,50'))).toBe('25000.50')
    expect(montoParaGuardar('26000', '25.000,50')).toBe('26000')
    expect(montoParaGuardar('25000', '25.000')).toBe('25000')
    expect(montoParaGuardar('', '25.000')).toBe('')
  })
  it('lectura accesible', () => {
    expect(lecturaMonto('1250000')).toBe('1.250.000 pesos')
    expect(lecturaMonto('1')).toBe('1 peso')
    expect(lecturaMonto('2')).toBe('2 pesos')
    expect(lecturaMonto('0')).toBe('0 pesos')
    expect(lecturaMonto('')).toBe('Sin monto')
  })
})
