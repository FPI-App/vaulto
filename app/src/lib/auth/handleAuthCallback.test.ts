import { describe, expect, it, vi } from 'vitest'

import { handleAuthCallback, type AuthClientLike } from './handleAuthCallback'
import { parseAuthCallback } from './parseAuthCallback'
import { createPendingAuthFlows, PENDING_AUTH_TTL_MS, type PendingAuthStorage } from './pendingAuthFlows'

function memoryStorage(): PendingAuthStorage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => void data.set(key, value),
    removeItem: async (key) => void data.delete(key),
  }
}

function sessionFor(email: string) {
  return { data: { session: { access_token: `at-${email}`, refresh_token: `rt-${email}`, user: { email } } }, error: null }
}

type Result = ReturnType<typeof sessionFor> | { data: null; error: unknown }

function fakeClient(result: Result) {
  const auth = {
    exchangeCodeForSession: vi.fn(async () => result),
    verifyOtp: vi.fn(async () => result),
    setSession: vi.fn(async () => ({ error: null })),
    signOut: vi.fn(async () => ({ error: null })),
  }
  return { client: { auth } as AuthClientLike, auth }
}

// `main` es el cliente principal (con persistencia); `isolated` verifica OTP sin persistir.
function setup(result: Result, now = () => 1_000) {
  const storage = memoryStorage()
  const pending = createPendingAuthFlows(storage, now)
  const main = fakeClient(result)
  const isolated = fakeClient(result)
  return {
    storage,
    pending,
    main,
    isolated,
    deps: { client: main.client, createIsolatedClient: () => isolated.client, pending },
  }
}

const parse = (url: string) => {
  const callback = parseAuthCallback(url)
  if (!callback) throw new Error('callback esperado')
  return callback
}

describe('handleAuthCallback — enlaces no solicitados', () => {
  it('no contacta a Auth ni toca la sesión si no hay solicitud vigente (OTP)', async () => {
    const t = setup(sessionFor('atacante@example.com'))
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?token_hash=hash-ajeno&type=email'), t.deps)
    expect(outcome).toEqual({ status: 'rejected', reason: 'unsolicited' })
    expect(t.isolated.auth.verifyOtp).not.toHaveBeenCalled()
    expect(t.main.auth.setSession).not.toHaveBeenCalled()
  })

  it('no intercambia códigos si no hay solicitud vigente (PKCE)', async () => {
    const t = setup(sessionFor('atacante@example.com'))
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?code=codigo-ajeno'), t.deps)
    expect(outcome).toEqual({ status: 'rejected', reason: 'unsolicited' })
    expect(t.main.auth.exchangeCodeForSession).not.toHaveBeenCalled()
  })

  it('un enlace con tokens crudos nunca llega a setSession, aunque haya solicitud vigente', async () => {
    const t = setup(sessionFor('victima@example.com'))
    await t.pending.register('victima@example.com', 'signup')
    const outcome = await handleAuthCallback(
      parse('vaulto://auth/callback#access_token=ajeno&refresh_token=ajeno'),
      t.deps,
    )
    expect(outcome).toEqual({ status: 'rejected', reason: 'invalid' })
    expect(t.main.auth.setSession).not.toHaveBeenCalled()
    expect(t.isolated.auth.setSession).not.toHaveBeenCalled()
  })

  it('rechaza un token_hash de otra cuenta aunque haya una solicitud pendiente, sin tocar el cliente principal', async () => {
    const t = setup(sessionFor('atacante@example.com'))
    await t.pending.register('victima@example.com', 'signup')
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?token_hash=hash-ajeno&type=email'), t.deps)
    expect(outcome).toEqual({ status: 'rejected', reason: 'mismatch' })
    expect(t.isolated.auth.verifyOtp).toHaveBeenCalledTimes(1)
    expect(t.main.auth.setSession).not.toHaveBeenCalled()
    expect(t.main.auth.signOut).not.toHaveBeenCalled()
    expect(await t.pending.list()).toHaveLength(1)
  })

  it('un token_hash de recuperación no sirve para una solicitud de registro del mismo correo', async () => {
    const t = setup(sessionFor('victima@example.com'))
    await t.pending.register('victima@example.com', 'signup')
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?token_hash=h&type=recovery'), t.deps)
    expect(outcome).toEqual({ status: 'rejected', reason: 'mismatch' })
    expect(t.main.auth.setSession).not.toHaveBeenCalled()
  })

  it('una solicitud caducada deja de habilitar callbacks', async () => {
    let now = 1_000
    const t = setup(sessionFor('victima@example.com'), () => now)
    await t.pending.register('victima@example.com', 'signup')
    now += PENDING_AUTH_TTL_MS + 1
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?token_hash=h&type=email'), t.deps)
    expect(outcome).toEqual({ status: 'rejected', reason: 'unsolicited' })
    expect(t.isolated.auth.verifyOtp).not.toHaveBeenCalled()
  })

  it('cierra la sesión local si un código PKCE produce una cuenta distinta a la solicitada', async () => {
    const t = setup(sessionFor('atacante@example.com'))
    await t.pending.register('victima@example.com', 'signup')
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?code=c'), t.deps)
    expect(outcome).toEqual({ status: 'rejected', reason: 'mismatch' })
    expect(t.main.auth.signOut).toHaveBeenCalledWith({ scope: 'local' })
  })

  it('propaga el fallo de Auth como rechazo sin consumir la solicitud', async () => {
    const t = setup({ data: null, error: new Error('otp_expired') })
    await t.pending.register('victima@example.com', 'signup')
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?token_hash=h&type=email'), t.deps)
    expect(outcome).toEqual({ status: 'rejected', reason: 'failed' })
    expect(await t.pending.list()).toHaveLength(1)
  })
})

describe('handleAuthCallback — recorridos legítimos', () => {
  it('confirma el registro con token_hash: verifica aislado y fija la sesión verificada en el cliente principal', async () => {
    const t = setup(sessionFor('Victima@Example.com'))
    await t.pending.register('victima@example.com', 'signup')
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?token_hash=h&type=email'), t.deps)
    expect(outcome).toEqual({ status: 'ok', isRecovery: false })
    expect(t.isolated.auth.verifyOtp).toHaveBeenCalledWith({ token_hash: 'h', type: 'email' })
    expect(t.main.auth.verifyOtp).not.toHaveBeenCalled()
    expect(t.main.auth.setSession).toHaveBeenCalledWith({
      access_token: 'at-Victima@Example.com',
      refresh_token: 'rt-Victima@Example.com',
    })
    expect(await t.pending.list()).toEqual([])
  })

  it('recuperación con token_hash marca recuperación y consume la solicitud', async () => {
    const t = setup(sessionFor('victima@example.com'))
    await t.pending.register('victima@example.com', 'recovery')
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?token_hash=h&type=recovery'), t.deps)
    expect(outcome).toEqual({ status: 'ok', isRecovery: true })
    expect(await t.pending.list()).toEqual([])
  })

  it('confirma el registro con código PKCE usando el cliente principal', async () => {
    const t = setup(sessionFor('victima@example.com'))
    await t.pending.register('victima@example.com', 'signup')
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?code=c'), t.deps)
    expect(outcome).toEqual({ status: 'ok', isRecovery: false })
    expect(t.main.auth.exchangeCodeForSession).toHaveBeenCalledWith('c')
    expect(t.main.auth.setSession).not.toHaveBeenCalled()
  })

  it('recuperación con código PKCE: el tipo sale de la solicitud local, no de la URL', async () => {
    const t = setup(sessionFor('victima@example.com'))
    await t.pending.register('victima@example.com', 'recovery')
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?code=c'), t.deps)
    expect(outcome).toEqual({ status: 'ok', isRecovery: true })
  })

  it('un type=recovery forzado en la URL no activa la recuperación de una solicitud de registro', async () => {
    const t = setup(sessionFor('victima@example.com'))
    await t.pending.register('victima@example.com', 'signup')
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?code=c&type=recovery'), t.deps)
    expect(outcome).toEqual({ status: 'ok', isRecovery: false })
  })

  it('conserva las demás solicitudes pendientes tras reiniciar (mismo almacenamiento)', async () => {
    const t = setup(sessionFor('victima@example.com'))
    await t.pending.register('victima@example.com', 'signup')
    await t.pending.register('otra@example.com', 'recovery')
    const reiniciado = createPendingAuthFlows(t.storage, () => 1_000)
    const outcome = await handleAuthCallback(parse('vaulto://auth/callback?token_hash=h&type=email'), {
      ...t.deps,
      pending: reiniciado,
    })
    expect(outcome.status).toBe('ok')
    expect((await reiniciado.list()).map((f) => f.email)).toEqual(['otra@example.com'])
  })
})

describe('pendingAuthFlows', () => {
  it('descartar la última solicitud elimina la clave del almacenamiento', async () => {
    const storage = memoryStorage()
    const pending = createPendingAuthFlows(storage, () => 1)
    await pending.register('victima@example.com', 'signup')
    await pending.discard('victima@example.com', 'signup')
    expect(await pending.list()).toEqual([])
    expect(storage.data.size).toBe(0)
  })

  it('ignora almacenamiento corrupto y entradas con forma inválida', async () => {
    const storage = memoryStorage()
    const pending = createPendingAuthFlows(storage, () => 5)
    storage.data.set('vaulto.auth.pending-flows', '{no-json')
    expect(await pending.list()).toEqual([])
    storage.data.set('vaulto.auth.pending-flows', JSON.stringify([{ email: 1 }, { email: 'a@b.c', kind: 'x', createdAt: 1 }]))
    expect(await pending.list()).toEqual([])
  })

  it('limita el número de solicitudes y normaliza el correo', async () => {
    const pending = createPendingAuthFlows(memoryStorage(), () => 10)
    for (let i = 0; i < 8; i++) await pending.register(` U${i}@Example.com `, 'signup')
    const list = await pending.list()
    expect(list).toHaveLength(5)
    expect(list[0]?.email).toBe('u3@example.com')
  })
})
