import { afterEach, beforeEach, expect, it } from 'vitest'
import { testDatabase } from '@/test/sqlite'
import { parametrosResumen, resumirAgregados, SQL_RESUMEN_MOVIMIENTOS, type FilaAgregada, type FiltrosResumen } from './resumenMovimientos'

let fixture: ReturnType<typeof testDatabase>
const sinFiltros: FiltrosResumen = { tipo: null, cuentaId: null, categoriaId: null, desde: null, hasta: null }

beforeEach(() => {
  fixture = testDatabase()
  fixture.sqlite.exec(`CREATE TABLE movimiento (id TEXT PRIMARY KEY, espacio_id TEXT, cuenta_id TEXT,
    cuenta_destino_id TEXT, categoria_id TEXT, tipo TEXT, monto TEXT, currency TEXT, fecha TEXT,
    nota TEXT, pago_id TEXT, created_at TEXT, updated_at TEXT, deleted_at TEXT)`)
})
afterEach(() => fixture.close())

let n = 0
function insertar(m: { tipo: string; monto: string; cuenta?: string; destino?: string | null; espacio?: string; borrado?: boolean }) {
  fixture.sqlite
    .prepare('INSERT INTO movimiento (id, espacio_id, cuenta_id, cuenta_destino_id, tipo, monto, fecha, deleted_at) VALUES (?,?,?,?,?,?,?,?)')
    .run(`m${n++}`, m.espacio ?? 'e1', m.cuenta ?? 'a', m.destino ?? null, m.tipo, m.monto, '2026-10-29T00:00:00Z', m.borrado ? '2026-10-30T00:00:00Z' : null)
}

async function resumen(f: FiltrosResumen = sinFiltros, espacio = 'e1') {
  const filas = await fixture.queries.getAll<FilaAgregada>(SQL_RESUMEN_MOVIMIENTOS, parametrosResumen(espacio, f))
  return resumirAgregados(filas, f.cuentaId)
}

it('suma más de 500 movimientos (no depende del límite de la lista)', async () => {
  for (let i = 0; i < 501; i++) insertar({ tipo: 'ingreso', monto: '1.00' })
  expect(await resumen()).toMatchObject({ entradas: '501.00', salidas: '0.00', neto: '501.00', cantidad: 501 })
})

it('suma centavos sin deriva decimal', async () => {
  for (const monto of ['0.01', '2.01', '0.48']) insertar({ tipo: 'ingreso', monto })
  expect((await resumen()).entradas).toBe('2.50')
})

it('ignora borrados y otros espacios; transferencias neutras sin cuenta', async () => {
  insertar({ tipo: 'ingreso', monto: '10.00' })
  insertar({ tipo: 'ingreso', monto: '99.00', borrado: true })
  insertar({ tipo: 'ingreso', monto: '99.00', espacio: 'e2' })
  insertar({ tipo: 'egreso', monto: '3.50' })
  insertar({ tipo: 'transferencia', monto: '40.00', destino: 'b' })
  expect(await resumen()).toMatchObject({ entradas: '10.00', salidas: '3.50', neto: '6.50' })
})

it('con cuenta, la transferencia entra o sale según el lado', async () => {
  insertar({ tipo: 'transferencia', monto: '40.00', cuenta: 'a', destino: 'b' })
  insertar({ tipo: 'transferencia', monto: '15.25', cuenta: 'b', destino: 'a' })
  insertar({ tipo: 'ingreso', monto: '5.00', cuenta: 'b' })
  expect(await resumen({ ...sinFiltros, cuentaId: 'a' })).toMatchObject({ entradas: '15.25', salidas: '40.00', neto: '-24.75' })
})

it('respeta filtros de tipo y fechas', async () => {
  insertar({ tipo: 'ingreso', monto: '10.00' })
  insertar({ tipo: 'egreso', monto: '4.00' })
  expect(await resumen({ ...sinFiltros, tipo: 'egreso' })).toMatchObject({ entradas: '0.00', salidas: '4.00' })
  expect((await resumen({ ...sinFiltros, desde: '2026-11-01T00:00:00Z' })).cantidad).toBe(0)
})
