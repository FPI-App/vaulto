import { describe, expect, it } from 'vitest'

import {
  colaVacia,
  descartar,
  DURACION_MAXIMA_SNACKBAR_MS,
  DURACION_MINIMA_SNACKBAR_MS,
  DURACION_SNACKBAR_MS,
  encolar,
  MAX_PENDIENTES,
  normalizarDuracion,
  REANUDACION_MINIMA_MS,
  tiempoRestante,
  vaciar,
} from './snackbarCola'

describe('cola del snackbar', () => {
  it('el primer aviso se muestra de inmediato con 5 s por defecto', () => {
    const s = encolar(colaVacia, { mensaje: 'Movimiento eliminado' })
    expect(s.actual).toMatchObject({ id: 1, mensaje: 'Movimiento eliminado', duracionMs: DURACION_SNACKBAR_MS })
    expect(s.pendientes).toHaveLength(0)
  })
  it('uno a la vez y en orden', () => {
    let s = encolar(colaVacia, { mensaje: 'A' })
    s = encolar(s, { mensaje: 'B' })
    s = encolar(s, { mensaje: 'C' })
    expect(s.actual?.mensaje).toBe('A')
    s = descartar(s, s.actual!.id)
    expect(s.actual?.mensaje).toBe('B')
    s = descartar(s, s.actual!.id)
    expect(s.actual?.mensaje).toBe('C')
    s = descartar(s, s.actual!.id)
    expect(s.actual).toBeNull()
  })
  it('descartar con un id viejo no avanza la cola', () => {
    let s = encolar(colaVacia, { mensaje: 'A' })
    s = encolar(s, { mensaje: 'B' })
    expect(descartar(s, 99)).toBe(s)
  })
  it('limita los pendientes y descarta los más antiguos', () => {
    let s = encolar(colaVacia, { mensaje: 'actual' })
    for (let i = 0; i < MAX_PENDIENTES + 2; i++) s = encolar(s, { mensaje: `p${i}` })
    expect(s.pendientes).toHaveLength(MAX_PENDIENTES)
    expect(s.pendientes[0]?.mensaje).toBe('p2')
  })
  it('conserva la acción y limita la duración', () => {
    const alPresionar = () => undefined
    const s = encolar(colaVacia, { mensaje: 'x', accion: { etiqueta: 'Deshacer', alPresionar }, duracionMs: 60000 })
    expect(s.actual?.accion?.etiqueta).toBe('Deshacer')
    expect(s.actual?.duracionMs).toBe(DURACION_MAXIMA_SNACKBAR_MS)
    expect(normalizarDuracion(10)).toBe(DURACION_MINIMA_SNACKBAR_MS)
    expect(normalizarDuracion(Number.NaN)).toBe(DURACION_SNACKBAR_MS)
  })
  it('vaciar limpia todo pero conserva el contador de ids', () => {
    const s = vaciar(encolar(encolar(colaVacia, { mensaje: 'A' }), { mensaje: 'B' }))
    expect(s.actual).toBeNull()
    expect(s.pendientes).toHaveLength(0)
    expect(s.siguienteId).toBe(3)
  })
  it('la pausa descuenta lo transcurrido pero deja un mínimo para decidir', () => {
    expect(tiempoRestante(5000, 1000)).toBe(4000)
    expect(tiempoRestante(2000, 1900)).toBe(REANUDACION_MINIMA_MS)
    expect(tiempoRestante(5000, -50)).toBe(5000)
  })
})
