// Seam real: bucle de subida de @powersync/shared-internals; red, adaptador y primera línea simulados.
// No ejercita el núcleo Rust ni NetInfo/AppState nativos: pendiente de dispositivo.
import { AbstractStreamingSyncImplementation, resolveSyncOptions, type LockOptions } from '@powersync/shared-internals'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SyncUploadError } from './SyncUploadError'
import { reintentarSubida, vigilarReintentoSubida, type SubidaReintentable } from './reintentoSubida'

vi.mock('@powersync/react-native', () => ({ UpdateType: {} }))

const RETRY_MS = 30

/** Conexión controlada por la prueba; sin triggerCrud automático en la primera línea (caso del reporte). */
class Sync extends AbstractStreamingSyncImplementation {
  up = true
  private wake?: () => void
  constructor(uploadCrud: () => Promise<void>) {
    super({
      adapter: { nextCrudItem: async () => ({ clientId: 1 }), updateLocalTarget: async () => false, registerListener: () => () => {} } as never,
      subscriptions: [], uploadCrud, postCheckpointRequest: () => null,
      logger: { log() {} } as never, remote: {} as never, serializedSchema: {},
    })
  }
  obtainLock<T>(options: LockOptions<T>) { return options.callback() }
  drop() { this.up = false; this.wake?.() }
  protected override async streamingSyncIteration(signal: AbortSignal) {
    if (!this.up) throw new Error('sin red')
    this.updateSyncStatus({ connected: true, connecting: false, priority_status: [], downloading: null, streams: [] })
    await new Promise<void>((resolve) => { this.wake = resolve; signal.addEventListener('abort', () => resolve(), { once: true }) })
    return null
  }
}

let sync: Sync
afterEach(async () => { await sync?.disconnect() })

async function arrancar(uploadCrud: () => Promise<void>) {
  sync = new Sync(uploadCrud)
  void sync.connect(resolveSyncOptions({ retryDelayMs: RETRY_MS, crudUploadThrottleMs: 5 }, 'http' as never))
  await vi.waitFor(() => expect(sync.isConnected).toBe(true))
}

function adaptador(): SubidaReintentable {
  return {
    get currentStatus() { return { connected: sync.isConnected, uploading: sync.syncStatus.uploading, uploadError: sync.syncStatus.uploadError } },
    get syncStreamImplementation() { return sync },
    registerListener: (l) => sync.registerListener({ statusChanged: (s) => l.statusChanged?.({ connected: s.connected }) }),
  }
}

describe('Reintento de la subida al reconectar (#25)', () => {
  it('falla con retry estando desconectado y, al reconectar, se vuelve a intentar sin acción del usuario', async () => {
    let intentos = 0
    await arrancar(async () => {
      intentos++
      if (intentos === 1) { sync.drop(); throw new SyncUploadError('retry') }
    })
    await vi.waitFor(() => expect(sync.isConnected).toBe(false))
    await new Promise((r) => setTimeout(r, RETRY_MS * 3)) // el bucle del SDK ya salió: nadie reintenta
    expect(intentos).toBe(1)
    const vigia = vigilarReintentoSubida(adaptador())
    sync.up = true // vuelve la red; el stream reconecta tras su retryDelay
    // El adaptador simulado siempre tiene CRUD pendiente: tras el reintento exitoso el SDK sigue drenando.
    // Lo que se prueba es que hubo al menos un reintento sin acción del usuario.
    await vi.waitFor(() => expect(intentos).toBeGreaterThanOrEqual(2), { timeout: RETRY_MS * 20 })
    vigia.detener()
  })

  it('alVolver (app a primer plano) reintenta solo si hay conexión y no hay subida en curso', async () => {
    let intentos = 0
    await arrancar(async () => { intentos++ })
    const db = adaptador()
    const antes = intentos
    expect(reintentarSubida(db)).toBe(true)
    await vi.waitFor(() => expect(intentos).toBeGreaterThan(antes))
    expect(reintentarSubida({ ...db, currentStatus: { connected: false, uploading: false } })).toBe(false)
    expect(reintentarSubida({ ...db, currentStatus: { connected: true, uploading: true } })).toBe(false)
  })

  it.each(['conflict', 'username', 'protocol', 'backend'] as const)('un error %s (lote bloqueado) no se reintenta automáticamente', (code) => {
    const trigger = vi.fn()
    const db: SubidaReintentable = {
      currentStatus: { connected: true, uploading: false, uploadError: new SyncUploadError(code) },
      syncStreamImplementation: { triggerCrudUpload: trigger },
      registerListener: () => () => {},
    }
    expect(reintentarSubida(db)).toBe(false)
    expect(trigger).not.toHaveBeenCalled()
  })

  it('un error retry sí se reintenta y el cambio a conectado dispara una sola vez', () => {
    const trigger = vi.fn()
    let listener: ((s: { connected: boolean }) => void) | undefined
    const status = { connected: false, uploading: false, uploadError: new SyncUploadError('retry') as Error | undefined }
    const db: SubidaReintentable = {
      currentStatus: status,
      syncStreamImplementation: { triggerCrudUpload: trigger },
      registerListener: (l) => { listener = l.statusChanged; return () => {} },
    }
    vigilarReintentoSubida(db)
    listener?.({ connected: false })
    expect(trigger).not.toHaveBeenCalled()
    status.connected = true
    listener?.({ connected: true })
    listener?.({ connected: true })
    expect(trigger).toHaveBeenCalledTimes(1)
  })
})
