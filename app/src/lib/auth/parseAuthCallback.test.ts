import { describe, expect, it } from 'vitest'

import { parseAuthCallback } from './parseAuthCallback'

describe('parseAuthCallback', () => {
  it('extrae un código PKCE del callback nativo permitido', () => {
    expect(parseAuthCallback('vaulto://auth/callback?code=one-time-code')).toEqual({
      type: 'code',
      code: 'one-time-code',
      isRecovery: false,
    })
  })

  it('rechaza tokens de sesión en el fragmento', () => {
    expect(parseAuthCallback('vaulto://auth/callback#access_token=access&refresh_token=refresh')).toEqual({ type: 'error' })
    expect(parseAuthCallback('vaulto://auth/callback#access_token=access&refresh_token=refresh&type=recovery')).toEqual({ type: 'error' })
  })

  it('rechaza tokens de sesión en la consulta y con cualquiera de los dos tokens', () => {
    expect(parseAuthCallback('vaulto://auth/callback?access_token=access&refresh_token=refresh')).toEqual({ type: 'error' })
    expect(parseAuthCallback('vaulto://auth/callback#access_token=access')).toEqual({ type: 'error' })
    expect(parseAuthCallback('vaulto://auth/callback#refresh_token=refresh')).toEqual({ type: 'error' })
    expect(parseAuthCallback('exp+vaulto://auth/callback#access_token=access&refresh_token=refresh')).toEqual({ type: 'error' })
  })

  it('no deja que tokens de sesión acompañen a un código o token_hash legítimo', () => {
    expect(parseAuthCallback('vaulto://auth/callback?code=one-time-code#access_token=a&refresh_token=r')).toEqual({ type: 'error' })
    expect(parseAuthCallback('vaulto://auth/callback?token_hash=h&type=email#access_token=a&refresh_token=r')).toEqual({ type: 'error' })
  })

  it('rechaza callbacks ambiguos con código y token_hash a la vez', () => {
    expect(parseAuthCallback('vaulto://auth/callback?code=c&token_hash=h&type=email')).toEqual({ type: 'error' })
    expect(parseAuthCallback('vaulto://auth/callback?code=c#token_hash=h&type=recovery')).toEqual({ type: 'error' })
  })

  it('rechaza un token_hash con tipo no admitido', () => {
    expect(parseAuthCallback('vaulto://auth/callback?token_hash=h&type=magiclink')).toEqual({ type: 'error' })
  })

  it('admite el callback de desarrollo con esquema exp+vaulto', () => {
    expect(parseAuthCallback('exp+vaulto://auth/callback?code=one-time-code')).toEqual({
      type: 'code',
      code: 'one-time-code',
      isRecovery: false,
    })
  })

  it('acepta token_hash de confirmación PKCE', () => {
    expect(parseAuthCallback('vaulto://auth/callback?token_hash=one-time-hash&type=email')).toEqual({
      type: 'otp',
      tokenHash: 'one-time-hash',
      otpType: 'email',
    })
  })

  it('acepta token_hash de recuperación PKCE', () => {
    expect(parseAuthCallback('vaulto://auth/callback?token_hash=one-time-hash&type=recovery')).toEqual({
      type: 'otp',
      tokenHash: 'one-time-hash',
      otpType: 'recovery',
    })
  })

  it('ignora enlaces de otras rutas y esquemas', () => {
    expect(parseAuthCallback('vaulto://movimientos/123?code=not-auth')).toBeNull()
    expect(parseAuthCallback('https://example.com/auth/callback?code=not-native')).toBeNull()
  })

  it('reconoce errores del callback sin conservar detalles de la URL', () => {
    expect(parseAuthCallback('vaulto://auth/callback?error=access_denied&error_description=expired')).toEqual({ type: 'error' })
  })

  it('rechaza un callback de Vaulto sin credencial de confirmación', () => {
    expect(parseAuthCallback('vaulto://auth/callback')).toEqual({ type: 'error' })
  })

  it('detecta callbacks de recuperación de contraseña', () => {
    expect(parseAuthCallback('vaulto://auth/callback?code=one-time-code&type=recovery')).toEqual({
      type: 'code',
      code: 'one-time-code',
      isRecovery: true,
    })
  })
})
