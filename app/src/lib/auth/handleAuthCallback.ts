import type { AuthCallback } from './parseAuthCallback'
import type { PendingAuthFlows, PendingAuthKind } from './pendingAuthFlows'

interface SessionLike {
  access_token: string
  refresh_token: string
  user?: { email?: string | null } | null
}

interface AuthResult {
  data: { session: SessionLike | null } | null
  error: unknown
}

// Subconjunto de SupabaseClient.auth que usa el manejo del callback.
export interface AuthClientLike {
  auth: {
    exchangeCodeForSession(code: string): Promise<AuthResult>
    verifyOtp(params: { token_hash: string; type: 'email' | 'recovery' }): Promise<AuthResult>
    setSession(session: { access_token: string; refresh_token: string }): Promise<{ error: unknown }>
    signOut(options: { scope: 'local' }): Promise<{ error: unknown }>
  }
}

export interface HandleAuthCallbackDeps {
  client: AuthClientLike
  // Cliente sin persistencia: el token_hash no está ligado al verifier local, así que se
  // verifica aquí para que una sesión ajena nunca llegue al cliente principal.
  createIsolatedClient: () => AuthClientLike
  pending: PendingAuthFlows
}

export type AuthCallbackRejection = 'invalid' | 'unsolicited' | 'mismatch' | 'failed'

export type AuthCallbackOutcome =
  | { status: 'ok'; isRecovery: boolean }
  | { status: 'rejected'; reason: AuthCallbackRejection }

const rejected = (reason: AuthCallbackRejection): AuthCallbackOutcome => ({ status: 'rejected', reason })

export async function handleAuthCallback(
  callback: AuthCallback,
  { client, createIsolatedClient, pending }: HandleAuthCallbackDeps,
): Promise<AuthCallbackOutcome> {
  if (callback.type === 'error') return rejected('invalid')

  // Sin una solicitud vigente hecha desde este dispositivo no se contacta a Auth.
  if ((await pending.list()).length === 0) return rejected('unsolicited')

  try {
    if (callback.type === 'code') {
      // PKCE: Auth valida el código contra el code_verifier guardado en este dispositivo.
      const { data, error } = await client.auth.exchangeCodeForSession(callback.code)
      if (error || !data?.session) return rejected('failed')
      const flow = await pending.match(data.session.user?.email, ['signup', 'recovery'])
      if (!flow) {
        await client.auth.signOut({ scope: 'local' })
        return rejected('mismatch')
      }
      await pending.discard(flow.email, flow.kind)
      return { status: 'ok', isRecovery: flow.kind === 'recovery' }
    }

    const kind: PendingAuthKind = callback.otpType === 'recovery' ? 'recovery' : 'signup'
    const { data, error } = await createIsolatedClient().auth.verifyOtp({
      token_hash: callback.tokenHash,
      type: callback.otpType,
    })
    if (error || !data?.session) return rejected('failed')
    const flow = await pending.match(data.session.user?.email, [kind])
    if (!flow) return rejected('mismatch')

    const { error: sessionError } = await client.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    })
    if (sessionError) return rejected('failed')
    await pending.discard(flow.email, flow.kind)
    return { status: 'ok', isRecovery: kind === 'recovery' }
  } catch {
    return rejected('failed')
  }
}
