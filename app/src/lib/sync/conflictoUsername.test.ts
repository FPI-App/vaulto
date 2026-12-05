// Conflicto de username al subir (23505 por perfil_username_unico) contra un servidor simulado.
// Ejercita el conector, las tiendas locales y la resolución reales sobre SQLite en memoria.
// No prueba Postgres/RLS, el texto real de los errores de PostgREST ni PowerSync nativo:
// la cola FIFO y la atomicidad del RPC son dobles que reproducen su contrato documentado en el código.
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'

import { completarOnboarding } from '@/features/onboarding/onboardingRepo'
import { resolverConflictoUsername } from '@/features/perfil/perfilRepo'
import { testDatabase } from '@/test/sqlite'
import { SupabaseConnector } from './SupabaseConnector'
import { SyncRecoveryStore, type SyncOperation } from './SyncRecoveryStore'
import { SyncUploadError } from './SyncUploadError'
import { UsernameConflictStore, conUsername, esConflictoDeUsername, usernameDelLote } from './UsernameConflictStore'

const mocks = vi.hoisted(() => ({ session: vi.fn(), createClient: vi.fn(), uuid: 0 }))
vi.mock('../supabase', () => ({ supabase: { auth: { getSession: mocks.session } } }))
vi.mock('@supabase/supabase-js', () => ({ createClient: mocks.createClient }))
vi.mock('@powersync/react-native', () => ({ UpdateType: { PUT: 'PUT', PATCH: 'PATCH', DELETE: 'DELETE' } }))
vi.mock('expo-crypto', () => ({ randomUUID: () => `00000000-0000-4000-8000-${String(++mocks.uuid).padStart(12, '0')}` }))

const USER = '11111111-1111-4111-8111-111111111111'
const OTHER = '22222222-2222-4222-8222-222222222222'
const CUENTA = '33333333-3333-4333-8333-333333333333'
const UNIQUE_VIOLATION = { code: '23505', message: 'duplicate key value violates unique constraint "perfil_username_unico"', details: 'Key (username)=(juan) already exists.' }

type Op = SyncOperation
interface Row { [column: string]: unknown }

/** Servidor simulado: lote atómico e idempotente por (batch_id, contenido); la unicidad es global. */
class Servidor {
  tablas: Record<string, Map<string, Row>> = { espacio: new Map(), espacio_miembro: new Map(), perfil: new Map(), cuenta: new Map() }
  ledger = new Map<string, string>()
  llamadas: { batchId: string; payload: string }[] = []
  aplicaciones = 0
  perderRespuesta = false
  fallaExterna: { code: string; message: string } | null = null
  sinRed = false

  constructor() {
    this.tablas.perfil!.set(OTHER, { id: OTHER, username: 'juan' }) // otra cuenta ya tiene el nombre
  }

  rpc(batchId: string, operaciones: Op[]) {
    if (this.sinRed) throw { code: 'NETWORK', message: 'QA-private-detail' }
    const payload = JSON.stringify(operaciones)
    this.llamadas.push({ batchId, payload })
    const previo = this.ledger.get(batchId)
    if (previo !== undefined) {
      if (previo !== payload) throw { code: '22023', message: 'La identidad del lote ya tiene otro contenido' }
      return { protocol: 1, batch_id: batchId, status: 'already_applied' }
    }
    if (this.fallaExterna) throw this.fallaExterna
    // Transacción: se trabaja sobre una copia y solo un lote completo se confirma (incluido el ledger).
    const copia = Object.fromEntries(Object.entries(this.tablas).map(([tabla, filas]) => [tabla, new Map(filas)]))
    for (const op of operaciones) {
      const filas = copia[op.table]!
      const actual = filas.get(op.id) ?? { id: op.id }
      const nueva = { ...actual, ...op.data }
      if (op.table === 'perfil' && typeof nueva.username === 'string') {
        for (const [id, fila] of filas) if (id !== op.id && fila.username === nueva.username) throw { ...UNIQUE_VIOLATION }
      }
      filas.set(op.id, nueva)
    }
    this.tablas = copia
    this.ledger.set(batchId, payload)
    this.aplicaciones++
    if (this.perderRespuesta) { this.perderRespuesta = false; throw { code: 'NETWORK', message: 'QA-private-detail' } }
    return { protocol: 1, batch_id: batchId, status: 'applied' }
  }
}

let servidor: Servidor
let database: ReturnType<typeof testDatabase>
// Cola FIFO de transacciones CRUD; `complete` solo retira la cabeza, como PowerSync.
let cola: { clientId: number; id: string; table: string; op: string; opData: Row }[][]
let completes: number

beforeEach(async () => {
  vi.clearAllMocks()
  mocks.uuid = 0
  vi.stubEnv('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_fixture')
  mocks.session.mockResolvedValue({ data: { session: { user: { id: USER }, access_token: 'fixture-not-a-real-token' } }, error: null })
  servidor = new Servidor()
  mocks.createClient.mockReturnValue({
    rpc: (_name: string, args: { p_lote_id: string; p_operaciones: Op[] }) => ({
      throwOnError: async () => ({ data: servidor.rpc(args.p_lote_id, args.p_operaciones) }),
    }),
  })
  database = testDatabase()
  database.sqlite.exec('CREATE TABLE cuenta (id TEXT PRIMARY KEY, espacio_id TEXT, nombre TEXT)')
  await new SyncRecoveryStore(database.queries).init()
  completes = 0
  // Alta sin red: el onboarding escribe local; la cola refleja esa transacción y una cuenta posterior.
  await completarOnboarding(database.db, USER, { nombre: 'Ana', apellido: 'Gómez', username: 'Juan' })
  const espacio = (await database.queries.getOptional<Row>('SELECT * FROM espacio'))!
  const miembro = (await database.queries.getOptional<Row>('SELECT * FROM espacio_miembro'))!
  const perfil = (await database.queries.getOptional<Row>('SELECT * FROM perfil'))!
  cola = [
    [
      { clientId: 1, id: String(espacio.id), table: 'espacio', op: 'PUT', opData: { nombre: 'Personal', owner_user_id: USER } },
      { clientId: 2, id: String(miembro.id), table: 'espacio_miembro', op: 'PUT', opData: { espacio_id: espacio.id, user_id: USER, rol: 'owner' } },
      { clientId: 3, id: USER, table: 'perfil', op: 'PUT', opData: { espacio_id: espacio.id, nombre: 'Ana', apellido: 'Gómez', username: perfil.username, onboarding_completo: 1 } },
    ],
    [{ clientId: 4, id: CUENTA, table: 'cuenta', op: 'PUT', opData: { espacio_id: espacio.id, nombre: 'Efectivo' } }],
  ]
})
afterEach(() => { database.close(); vi.unstubAllEnvs() })

/** Un conector nuevo equivale a reiniciar la app: toda su memoria sale de las tablas locales. */
function conector() {
  return new SupabaseConnector(USER, new SyncRecoveryStore(database.queries), undefined, new UsernameConflictStore(database.queries))
}
const fuente = () => ({
  getClientId: async () => 'QA-device',
  getNextCrudTransaction: async () => cola.length ? { crud: cola[0]!, complete: async () => { completes++; cola.shift() } } : null,
}) as unknown as Parameters<SupabaseConnector['uploadData']>[0]
const subir = (c = conector()) => c.uploadData(fuente())
const CABEZA = 'QA-device:1:3'
const operacionesCabeza = () => cola[0]!.map((e) => ({ table: e.table, id: e.id, op: e.op, data: e.opData })) as Op[]

describe('Conflicto de username: detección', () => {
  it('rechaza el lote, no aplica nada parcial, registra el conflicto y conserva la cola completa', async () => {
    await expect(subir()).rejects.toMatchObject({ code: 'username' })
    expect(completes).toBe(0)
    expect(cola).toHaveLength(2)
    expect(servidor.tablas.espacio!.size).toBe(0)
    expect(servidor.tablas.espacio_miembro!.size).toBe(0)
    expect(servidor.tablas.perfil!.has(USER)).toBe(false)
    expect(servidor.ledger.size).toBe(0)
    const fila = await new UsernameConflictStore(database.queries).get(CABEZA, operacionesCabeza())
    expect(fila).toMatchObject({ batch_id: CABEZA, rejected_username: 'juan', chosen_username: null, status: 'blocked' })
    // El alta fue local: el perfil sigue con el username canónico (minúsculas) y los datos intactos.
    expect(await database.queries.getOptional('SELECT username, nombre FROM perfil WHERE id = ?', [USER])).toEqual({ username: 'juan', nombre: 'Ana' })
  })

  it('mientras no haya elección no vuelve a llamar al servidor ni deja pasar el lote siguiente', async () => {
    await expect(subir()).rejects.toBeInstanceOf(SyncUploadError)
    const llamadas = servidor.llamadas.length
    for (let i = 0; i < 3; i++) await expect(subir()).rejects.toMatchObject({ code: 'username' })
    expect(servidor.llamadas).toHaveLength(llamadas)
    expect(cola).toHaveLength(2)
    expect(servidor.tablas.cuenta!.size).toBe(0)
  })

  it('un error de red al dar de alta sin conexión no se confunde con un conflicto', async () => {
    servidor.sinRed = true
    await expect(subir()).rejects.toMatchObject({ code: 'retry' })
    expect(await database.queries.getOptional('SELECT count(*) n FROM vaulto_username_conflict')).toEqual({ n: 0 })
    servidor.sinRed = false
    servidor.tablas.perfil!.delete(OTHER) // el nombre quedó libre: el lote original se envía tal cual
    await subir()
    expect(servidor.tablas.perfil!.get(USER)?.username).toBe('juan')
    expect(completes).toBe(1)
  })

  it('un 23505 de otra restricción no se registra como conflicto de username (permanece como reintento)', async () => {
    servidor.fallaExterna = { code: '23505', message: 'duplicate key value violates unique constraint "espacio_miembro_espacio_id_user_id_key"' }
    await expect(subir()).rejects.toMatchObject({ code: 'retry' })
    expect(await database.queries.getOptional('SELECT count(*) n FROM vaulto_username_conflict')).toEqual({ n: 0 })
  })
})

describe('Conflicto de username: resolución elegida', () => {
  async function bloquear() {
    await expect(subir()).rejects.toMatchObject({ code: 'username' })
  }

  it('reenvía el mismo lote con el nombre elegido, conserva su identidad y drena la cola sin pérdida ni duplicados', async () => {
    await bloquear()
    await resolverConflictoUsername(database.db, USER, CABEZA, ' Juan_2 ')
    // Lo que PowerSync encolaría por el UPDATE local de la resolución (después de la cabeza).
    cola.push([{ clientId: 5, id: USER, table: 'perfil', op: 'PATCH', opData: { username: 'juan_2', updated_at: 'x' } }])

    await subir() // cabeza
    expect(servidor.llamadas.at(-1)?.batchId).toBe(CABEZA)
    const enviado = JSON.parse(servidor.llamadas.at(-1)!.payload) as Op[]
    expect(enviado.map((o) => [o.table, o.id, o.op])).toEqual([
      ['espacio', enviado[0]!.id, 'PUT'], ['espacio_miembro', enviado[1]!.id, 'PUT'], ['perfil', USER, 'PUT'],
    ])
    expect(enviado[2]!.data.username).toBe('juan_2')
    expect(enviado[2]!.data.nombre).toBe('Ana')

    await subir() // cuenta posterior
    await subir() // PATCH de perfil, idempotente con la cabeza
    expect(cola).toEqual([])
    expect(completes).toBe(3)
    expect(servidor.tablas.perfil!.get(USER)).toMatchObject({ username: 'juan_2', nombre: 'Ana', espacio_id: enviado[0]!.id, onboarding_completo: 1 })
    expect(servidor.tablas.perfil!.get(OTHER)).toEqual({ id: OTHER, username: 'juan' }) // la otra cuenta no cambia
    expect(servidor.tablas.espacio!.size).toBe(1)
    expect(servidor.tablas.espacio_miembro!.size).toBe(1)
    expect([...servidor.tablas.cuenta!.values()]).toEqual([expect.objectContaining({ id: CUENTA, nombre: 'Efectivo', espacio_id: enviado[0]!.id })])
    expect(servidor.aplicaciones).toBe(3)
    expect(await database.queries.getOptional('SELECT username FROM perfil WHERE id = ?', [USER])).toEqual({ username: 'juan_2' })
    expect(await database.queries.getOptional('SELECT status FROM vaulto_username_conflict')).toEqual({ status: 'applied' })
  })

  it('con respuesta perdida y reinicio de la app reenvía el mismo lote byte a byte y no lo aplica dos veces', async () => {
    await bloquear()
    await resolverConflictoUsername(database.db, USER, CABEZA, 'juan_2')
    servidor.perderRespuesta = true
    await expect(subir()).rejects.toMatchObject({ code: 'retry' })
    expect(completes).toBe(0)
    await subir(conector()) // conector nuevo: reinicio
    const [primera, segunda] = servidor.llamadas.slice(-2)
    expect(segunda).toEqual(primera)
    expect(primera?.batchId).toBe(CABEZA)
    expect(servidor.aplicaciones).toBe(1)
    expect(completes).toBe(1)
    expect(cola).toHaveLength(1)
    // Si complete() se pierde tras el recibo, el siguiente intento sigue enviando el contenido elegido.
    await subir()
    expect(servidor.tablas.cuenta!.size).toBe(1)
    expect(servidor.tablas.perfil!.get(USER)?.username).toBe('juan_2')
  })

  it('el conflicto sobrevive a un reinicio antes de elegir y la elección sobrevive antes de enviar', async () => {
    await bloquear()
    await expect(subir(conector())).rejects.toMatchObject({ code: 'username' })
    await resolverConflictoUsername(database.db, USER, CABEZA, 'juan_2')
    await subir(conector())
    expect(servidor.tablas.perfil!.get(USER)?.username).toBe('juan_2')
  })

  it('si el nombre elegido también está ocupado vuelve a bloquear con ese nombre y permite elegir otro', async () => {
    servidor.tablas.perfil!.set('44444444-4444-4444-8444-444444444444', { id: '44444444-4444-4444-8444-444444444444', username: 'juan_2' })
    await bloquear()
    await resolverConflictoUsername(database.db, USER, CABEZA, 'juan_2')
    await expect(subir()).rejects.toMatchObject({ code: 'username' })
    expect(await new UsernameConflictStore(database.queries).get(CABEZA, operacionesCabeza())).toMatchObject({ status: 'blocked', rejected_username: 'juan_2', chosen_username: null })
    expect(servidor.ledger.size).toBe(0)
    await resolverConflictoUsername(database.db, USER, CABEZA, 'juan_3')
    await subir()
    expect(servidor.tablas.perfil!.get(USER)?.username).toBe('juan_3')
    expect(completes).toBe(1)
  })

  it('la resolución valida el formato, el nombre rechazado, los nombres locales y el estado del conflicto', async () => {
    await expect(resolverConflictoUsername(database.db, USER, CABEZA, 'x')).rejects.toThrow('entre 3 y 24')
    await expect(resolverConflictoUsername(database.db, USER, 'otro-lote', 'juan_2')).rejects.toThrow('ya no está pendiente')
    await bloquear()
    await expect(resolverConflictoUsername(database.db, USER, CABEZA, 'x')).rejects.toThrow('entre 3 y 24')
    await expect(resolverConflictoUsername(database.db, USER, CABEZA, 'JUAN')).rejects.toThrow('ya está ocupado')
    database.sqlite.exec("INSERT INTO perfil (id, username) VALUES ('local-otro', 'ocupado_local')")
    await expect(resolverConflictoUsername(database.db, USER, CABEZA, 'ocupado_local')).rejects.toThrow('ya está ocupado')
    // Una resolución inválida no toca el perfil ni la elección.
    expect(await database.queries.getOptional('SELECT username FROM perfil WHERE id = ?', [USER])).toEqual({ username: 'juan' })
    expect(await database.queries.getOptional('SELECT status, chosen_username FROM vaulto_username_conflict')).toEqual({ status: 'blocked', chosen_username: null })
    await resolverConflictoUsername(database.db, USER, CABEZA, 'juan_2')
    await expect(resolverConflictoUsername(database.db, USER, CABEZA, 'juan_3')).rejects.toThrow('ya no está pendiente')
  })

  it('un lote cuyo contenido cambió respecto al conflicto guardado no se envía', async () => {
    await bloquear()
    cola[0]![0]!.opData.nombre = 'Cambiado' // mismo batch_id, otro contenido
    await expect(subir()).rejects.toMatchObject({ code: 'retry' })
    expect(servidor.llamadas).toHaveLength(1)
  })
})

describe('UsernameConflictStore: utilidades', () => {
  const ops: Op[] = [
    { table: 'espacio', id: 'e', op: 'PUT', data: { nombre: 'Personal' } },
    { table: 'perfil', id: 'p', op: 'PUT', data: { username: 'juan', nombre: 'Ana' } },
    { table: 'cuenta', id: 'c', op: 'PUT', data: { username: 'no-es-perfil' } },
  ]
  it('reescribe solo el username de operaciones de perfil y conserva orden y demás datos', () => {
    expect(conUsername(ops, 'juan_2')).toEqual([ops[0], { ...ops[1], data: { username: 'juan_2', nombre: 'Ana' } }, ops[2]])
    expect(ops[1]!.data.username).toBe('juan')
    expect(usernameDelLote(ops)).toBe('juan')
    expect(usernameDelLote([ops[0]!])).toBeNull()
    expect(usernameDelLote([{ table: 'perfil', id: 'p', op: 'PATCH', data: { nombre: 'Ana' } }])).toBeNull()
  })
  it('reconoce el 23505 de perfil_username_unico y no otros', () => {
    expect(esConflictoDeUsername(UNIQUE_VIOLATION)).toBe(true)
    expect(esConflictoDeUsername({ code: '23505', message: 'x', details: 'Key (username)=(a) already exists.' })).toBe(true)
    expect(esConflictoDeUsername({ code: '23505', message: 'duplicate key value violates unique constraint "otra"', details: 'Key (username)=(a)' })).toBe(false)
    expect(esConflictoDeUsername({ code: '23514', message: 'perfil_username_unico' })).toBe(false)
    expect(esConflictoDeUsername(null)).toBe(false)
  })
})
