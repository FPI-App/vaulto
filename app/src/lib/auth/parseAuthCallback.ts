export type AuthCallback =
  | { type: 'code'; code: string; isRecovery: boolean }
  | { type: 'otp'; tokenHash: string; otpType: 'email' | 'recovery' }
  | { type: 'error' }

export function parseAuthCallback(url: string): AuthCallback | null {
  let parsedUrl: URL
  try {
    parsedUrl = new URL(url)
  } catch {
    return null
  }
  const isVaultoScheme = parsedUrl.protocol === 'vaulto:' || parsedUrl.protocol === 'exp+vaulto:'
  const isCallbackRoute =
    (parsedUrl.hostname === 'auth' && parsedUrl.pathname === '/callback') ||
    (parsedUrl.hostname === '' && parsedUrl.pathname === '/auth/callback')

  if (!isVaultoScheme || !isCallbackRoute) return null

  const params = new URLSearchParams(parsedUrl.search)
  const fragmentParams = new URLSearchParams(parsedUrl.hash.slice(1))
  for (const [key, value] of fragmentParams) params.set(key, value)

  if (params.has('error_code') || params.has('error')) return { type: 'error' }

  // Una sesión ya emitida (access_token/refresh_token) no está ligada a ninguna solicitud
  // hecha desde este dispositivo: quien envíe el enlace elige la cuenta. Nunca se acepta.
  if (params.has('access_token') || params.has('refresh_token')) return { type: 'error' }

  const code = params.get('code')
  const tokenHash = params.get('token_hash')
  const otpType = params.get('type')

  // Credenciales ambiguas: ninguna combinación emitida por Auth lleva ambas.
  if (code && tokenHash) return { type: 'error' }

  if (tokenHash && (otpType === 'email' || otpType === 'recovery')) {
    return { type: 'otp', tokenHash, otpType }
  }

  if (code) return { type: 'code', code, isRecovery: otpType === 'recovery' }

  return { type: 'error' }
}
