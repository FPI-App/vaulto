import { describe, expect, it } from 'vitest'

import { atajoActivo, claveDeFecha, fechaDeAtajo, fechaDeClave, formatearClave } from './fechaSelector'

const hoy = new Date(2026, 11, 6, 9, 30) // 6 dic 2026

describe('SelectorFecha: lógica pura', () => {
  it('clave <-> fecha local, sin desfase de zona', () => {
    expect(claveDeFecha(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    const f = fechaDeClave('2026-03-09')
    expect(f && claveDeFecha(f)).toBe('2026-03-09')
    expect(f?.getHours()).toBe(12)
  })
  it('rechaza fechas inexistentes y formatos raros', () => {
    expect(fechaDeClave('2026-02-30')).toBeNull()
    expect(fechaDeClave('2026-13-01')).toBeNull()
    expect(fechaDeClave('06/12/2026')).toBeNull()
    expect(fechaDeClave('')).toBeNull()
  })
  it('atajos: hoy, en 7 días y fin de mes', () => {
    expect(fechaDeAtajo('hoy', hoy)).toBe('2026-12-06')
    expect(fechaDeAtajo('en7dias', hoy)).toBe('2026-12-13')
    expect(fechaDeAtajo('finDeMes', hoy)).toBe('2026-12-31')
  })
  it('atajos cruzan mes y año; fin de mes en febrero bisiesto', () => {
    expect(fechaDeAtajo('en7dias', new Date(2026, 11, 28))).toBe('2027-01-04')
    expect(fechaDeAtajo('finDeMes', new Date(2028, 1, 10))).toBe('2028-02-29')
  })
  it('marca el atajo activo solo si coincide exacto', () => {
    expect(atajoActivo('2026-12-31', hoy)).toBe('finDeMes')
    expect(atajoActivo('2026-12-13', hoy)).toBe('en7dias')
    expect(atajoActivo('2026-12-20', hoy)).toBeNull()
  })
  it('formato es-CO legible', () => {
    const texto = formatearClave('2026-12-06')
    expect(texto).toMatch(/6/)
    expect(texto).toMatch(/2026/)
    expect(texto.toLowerCase()).toMatch(/dic/)
    expect(formatearClave('basura')).toBe('')
  })
})
