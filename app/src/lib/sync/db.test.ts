// Ejecuta la apertura de producción; filesystem, SecureStore, exportación y SDK son dobles.
// No verifica cifrado, archivos SQLite ni sincronización nativa.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  files: new Set<string>(),
  storage: new Map<string, string>(),
  exportLegacy: vi.fn(),
  construct: vi.fn(),
  connect: vi.fn(async () => {}),
  close: vi.fn(async () => {}),
  cipher: true,
}))

vi.mock('expo-file-system', () => ({
  Paths: { document: { uri: 'file:///data/user/0/com.vaulto.app/files/' } },
  File: class {
    uri: string
    constructor(parent: string | { uri: string }, name?: string) {
      const uri = typeof parent === 'string' ? parent : parent.uri
      this.uri = name ? `${uri.replace(/\/$/, '')}/${name}` : uri
    }
    get exists() { return mocks.files.has(this.uri) }
  },
  Directory: class {
    uri: string
    constructor(parent: { uri: string }, name: string) { this.uri = `${parent.uri}${name}/` }
    create() {}
  },
}))
vi.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'device-only',
  getItemAsync: async (key: string) => mocks.storage.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => { mocks.storage.set(key, value) },
}))
vi.mock('expo-crypto', () => ({ getRandomBytesAsync: async () => new Uint8Array(32).fill(7) }))
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }))
vi.mock('@op-engineering/op-sqlite', () => ({ isSQLCipher: () => mocks.cipher }))
vi.mock('@vaulto/shared/powersync', () => ({ AppSchema: {} }))
vi.mock('@/lib/db/exportLegacyDatabase', () => ({ exportLegacyDatabase: mocks.exportLegacy }))
vi.mock('./SupabaseConnector', () => ({ SupabaseConnector: class {} }))
vi.mock('./SyncRecoveryStore', () => ({ SyncRecoveryStore: class { async init() {} } }))
vi.mock('./CategorySeedIntent', () => ({ isCategorySeedIntent: vi.fn() }))
vi.mock('@powersync/react-native', () => ({
  PowerSyncDatabase: class {
    constructor(options: unknown) { mocks.construct(options) }
    async init() {}
    async getOptional() { return { cipher_version: 'test-double' } }
    connect = mocks.connect
    close = mocks.close
  },
}))

const user = '11111111-1111-4111-8111-111111111111'
const other = '22222222-2222-4222-8222-222222222222'
const directory = 'file:///data/user/0/com.vaulto.app/files/vaulto-databases/'
const migrated = `vaulto-${user}-migrated-33333333-3333-4333-8333-333333333333.sqlite`
const keyName = `vaulto.database.v1.${user}`

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  mocks.files.clear()
  mocks.storage.clear()
  mocks.cipher = true
  mocks.exportLegacy.mockReset()
  mocks.exportLegacy.mockImplementation(async () => {
    mocks.files.add(`${directory}${migrated}`)
    return { filename: migrated, fingerprint: 'a'.repeat(64) }
  })
})

describe('Migración desde la apertura normal de la base', () => {
  it.each([
    'file:///data/user/0/com.vaulto.app/files/vaulto.sqlite',
    'file:///data/user/0/com.vaulto.app/databases/vaulto.sqlite',
  ])('migra la fuente Android %s y reutiliza la copia al reabrir', async (source) => {
    mocks.files.add(source)
    const { databaseSessions } = await import('./db')
    const first = await databaseSessions.acquire(user)
    expect(mocks.exportLegacy).toHaveBeenCalledWith(user, expect.objectContaining({ uri: source }), directory, '07'.repeat(32))
    expect(mocks.construct).toHaveBeenLastCalledWith(expect.objectContaining({
      database: expect.objectContaining({ dbFilename: migrated, sqliteOptions: { encryptionKey: '07'.repeat(32) } }),
    }))
    await first.release()
    // Recrea los singletons de apertura, conservando solo los dobles de disco/SecureStore.
    vi.resetModules()
    const reopened = await import('./db')
    const second = await reopened.databaseSessions.acquire(user)
    expect(mocks.exportLegacy).toHaveBeenCalledTimes(1)
    expect(mocks.files.has(source)).toBe(true)
    expect(mocks.storage.get(`${keyName}.migration`)).toContain(migrated)
    await second.release()
  })

  it('no abre ni conecta una copia cuya exportación falló y permite reintentar', async () => {
    mocks.files.add('file:///data/user/0/com.vaulto.app/files/vaulto.sqlite')
    mocks.exportLegacy.mockRejectedValueOnce(new Error('exportación incompleta'))
    const { databaseSessions } = await import('./db')
    await expect(databaseSessions.acquire(user)).rejects.toThrow('exportación incompleta')
    expect(mocks.construct).not.toHaveBeenCalled()
    expect(mocks.connect).not.toHaveBeenCalled()
    expect(mocks.storage.has(`${keyName}.migration`)).toBe(false)
    const lease = await databaseSessions.acquire(user)
    expect(mocks.exportLegacy).toHaveBeenCalledTimes(2)
    await lease.release()
  })

  it('al cambiar A → B → A no vuelve a atribuir la fuente legacy a B', async () => {
    mocks.files.add('file:///data/user/0/com.vaulto.app/files/vaulto.sqlite')
    const { databaseSessions } = await import('./db')
    const a = await databaseSessions.acquire(user)
    const b = await databaseSessions.acquire(other)
    await a.release()
    expect(mocks.construct).toHaveBeenLastCalledWith(expect.objectContaining({
      database: expect.objectContaining({ dbFilename: `vaulto-${other}.sqlite` }),
    }))
    await b.release()
    const resumed = await databaseSessions.acquire(user)
    expect(mocks.exportLegacy).toHaveBeenCalledTimes(1)
    expect(mocks.storage.has(`vaulto.database.v1.${other}.migration`)).toBe(false)
    await resumed.release()
  })

  it('no recrea una copia migrada ausente ni sustituye su llave', async () => {
    mocks.storage.set(`${keyName}.migration`, JSON.stringify({ filename: migrated, fingerprint: 'a'.repeat(64) }))
    mocks.storage.set(keyName, '08'.repeat(32))
    const { databaseSessions } = await import('./db')
    await expect(databaseSessions.acquire(user)).rejects.toThrow('No se encontró la copia migrada')
    expect(mocks.exportLegacy).not.toHaveBeenCalled()
    expect(mocks.construct).not.toHaveBeenCalled()
    expect(mocks.storage.get(keyName)).toBe('08'.repeat(32))
  })
})
