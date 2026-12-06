import { describe, expect, it } from 'vitest'

import { clasificarError, mensajeError } from './mensajeError'

describe('mensajeError', () => {
  it('red: pide revisar la conexión e incluye la acción', () => {
    expect(mensajeError(new TypeError('Network request failed'), { accion: 'guardar el gasto' })).toBe(
      'No pudimos guardar el gasto. Revisa tu conexión e inténtalo de nuevo.',
    )
  })
  it('conserva las distinciones útiles de autenticación', () => {
    expect(mensajeError(new Error('Invalid login credentials'))).toMatch(/correo o la contraseña/)
    expect(mensajeError(new Error('Email not confirmed'))).toMatch(/confirmas tu correo/)
    expect(mensajeError({ message: 'User already registered' })).toMatch(/Ya existe una cuenta/)
    expect(mensajeError(new Error('Password should be at least 6 characters'))).toMatch(/contraseña/)
    expect(mensajeError(new Error('email rate limit exceeded'))).toMatch(/varios intentos/)
  })
  it('mensajes de dominio en español se muestran con punto final', () => {
    expect(mensajeError(new RangeError('El abono supera el saldo pendiente'))).toBe('El abono supera el saldo pendiente.')
    expect(mensajeError(new Error('Ese nombre de usuario ya está ocupado.'))).toBe('Ese nombre de usuario ya está ocupado.')
  })
  it('nunca expone mensajes técnicos', () => {
    const tecnico = new Error('SQLITE_CONSTRAINT: UNIQUE constraint failed: movimiento.id at /data/user/0/app')
    const texto = mensajeError(tecnico, { accion: 'guardar el gasto' })
    expect(texto).toBe('No pudimos guardar el gasto. Inténtalo de nuevo; si sigue pasando, cierra y vuelve a abrir la app.')
    expect(texto).not.toMatch(/SQLITE|constraint|\/data/i)
  })
  it('valores no-Error y sin acción', () => {
    expect(mensajeError(undefined)).toMatch(/^No pudimos completar la operación\./)
    expect(mensajeError('boom')).toMatch(/^No pudimos completar la operación\./)
    expect(clasificarError(null)).toBe('desconocido')
  })
})
