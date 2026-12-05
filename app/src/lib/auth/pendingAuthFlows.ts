// Registro de solicitudes de correo (registro y recuperación) hechas desde este dispositivo.
// Un enlace de Auth solo se procesa si existe una solicitud vigente para ese mismo correo.

export type PendingAuthKind = 'signup' | 'recovery'

export interface PendingAuthFlow {
  email: string
  kind: PendingAuthKind
  createdAt: number
}

export interface PendingAuthStorage {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
  removeItem(key: string): Promise<void>
}

export const PENDING_AUTH_STORAGE_KEY = 'vaulto.auth.pending-flows'
// Margen sobre la vigencia máxima de los enlaces de Auth (24 h).
export const PENDING_AUTH_TTL_MS = 24 * 60 * 60 * 1000
const MAX_PENDING_FLOWS = 5

export function normalizeAuthEmail(email: string): string {
  return email.trim().toLowerCase()
}

function isPendingFlow(value: unknown): value is PendingAuthFlow {
  if (!value || typeof value !== 'object') return false
  const flow = value as Record<string, unknown>
  return (
    typeof flow.email === 'string' &&
    (flow.kind === 'signup' || flow.kind === 'recovery') &&
    typeof flow.createdAt === 'number'
  )
}

export function createPendingAuthFlows(storage: PendingAuthStorage, now: () => number = Date.now) {
  async function read(): Promise<PendingAuthFlow[]> {
    let raw: string | null
    try {
      raw = await storage.getItem(PENDING_AUTH_STORAGE_KEY)
    } catch {
      return []
    }
    if (!raw) return []
    try {
      const parsed: unknown = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      const current = now()
      return parsed
        .filter(isPendingFlow)
        .filter((flow) => flow.createdAt <= current && current - flow.createdAt < PENDING_AUTH_TTL_MS)
    } catch {
      return []
    }
  }

  async function write(flows: PendingAuthFlow[]): Promise<void> {
    if (flows.length === 0) {
      await storage.removeItem(PENDING_AUTH_STORAGE_KEY)
      return
    }
    await storage.setItem(PENDING_AUTH_STORAGE_KEY, JSON.stringify(flows))
  }

  return {
    list: read,

    async register(email: string, kind: PendingAuthKind): Promise<void> {
      const normalized = normalizeAuthEmail(email)
      const rest = (await read()).filter((flow) => !(flow.email === normalized && flow.kind === kind))
      rest.push({ email: normalized, kind, createdAt: now() })
      await write(rest.slice(-MAX_PENDING_FLOWS))
    },

    async discard(email: string, kind: PendingAuthKind): Promise<void> {
      const normalized = normalizeAuthEmail(email)
      await write((await read()).filter((flow) => !(flow.email === normalized && flow.kind === kind)))
    },

    // Devuelve la solicitud más reciente que coincide con el correo de la sesión obtenida.
    async match(email: string | null | undefined, kinds: PendingAuthKind[]): Promise<PendingAuthFlow | null> {
      if (!email) return null
      const normalized = normalizeAuthEmail(email)
      const candidates = (await read()).filter((flow) => flow.email === normalized && kinds.includes(flow.kind))
      candidates.sort((a, b) => b.createdAt - a.createdAt)
      return candidates[0] ?? null
    },
  }
}

export type PendingAuthFlows = ReturnType<typeof createPendingAuthFlows>
