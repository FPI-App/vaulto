import type { QueryExecutor } from '@/lib/db/DatabaseWriter'

import type { SyncOperation } from './SyncRecoveryStore'

export const USERNAME_CONSTRAINT = 'perfil_username_unico'

/**
 * Tabla local normal, fuera de los streams y de la cola CRUD (la protege SQLCipher).
 * Registra un lote cuyo username chocó en el servidor con otra cuenta (23505). El servidor
 * revierte el lote completo y no guarda su identidad, así que el mismo lote puede volver a
 * enviarse con el username elegido por la persona, sin tocar la cola de PowerSync.
 */
export const USERNAME_CONFLICT_DDL = `CREATE TABLE IF NOT EXISTS vaulto_username_conflict (
  batch_id TEXT PRIMARY KEY, operations_json TEXT NOT NULL,
  rejected_username TEXT NOT NULL, chosen_username TEXT,
  status TEXT NOT NULL CHECK (status IN ('blocked', 'chosen', 'applied')),
  created_at TEXT NOT NULL, confirmed_at TEXT
)`

export interface UsernameConflictRow {
  batch_id: string
  operations_json: string
  rejected_username: string
  chosen_username: string | null
  status: 'blocked' | 'chosen' | 'applied'
}

function perfilConUsername(operations: readonly SyncOperation[]) {
  return operations.filter((op) => op.table === 'perfil' && (op.op === 'PUT' || op.op === 'PATCH') && typeof op.data.username === 'string')
}

/** Username que el lote intenta fijar en el perfil, o null si no toca ese campo. */
export function usernameDelLote(operations: readonly SyncOperation[]): string | null {
  const ops = perfilConUsername(operations)
  const last = ops[ops.length - 1]
  return typeof last?.data.username === 'string' ? last.data.username : null
}

/** Copia del lote con el username elegido; el resto de operaciones y su orden no cambian. */
export function conUsername(operations: readonly SyncOperation[], username: string): SyncOperation[] {
  return operations.map((op) => (
    perfilConUsername([op]).length ? { ...op, data: { ...op.data, username } } : op
  ))
}

/** El error 23505 de Postgres/PostgREST corresponde a la unicidad de username del perfil. */
export function esConflictoDeUsername(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error) || error.code !== '23505') return false
  const text = ['message', 'details'].map((key) => (key in error && typeof (error as Record<string, unknown>)[key] === 'string' ? (error as Record<string, string>)[key] : '')).join(' ')
  const named = /constraint "([^"]+)"/.exec(text)?.[1]
  if (named) return named === USERNAME_CONSTRAINT
  return /Key \(username\)=/.test(text)
}

export class UsernameConflictStore {
  constructor(private readonly db: Pick<QueryExecutor, 'execute' | 'getOptional'>) {}

  async init(): Promise<void> {
    await this.db.execute(USERNAME_CONFLICT_DDL)
  }

  async get(batchId: string, operations: readonly SyncOperation[]): Promise<UsernameConflictRow | null> {
    const row = await this.db.getOptional<UsernameConflictRow>('SELECT * FROM vaulto_username_conflict WHERE batch_id = ?', [batchId])
    if (row && row.operations_json !== JSON.stringify(operations)) {
      throw new Error('El lote guardado no coincide con la cola pendiente')
    }
    return row
  }

  /** Registra o reabre el conflicto. `rejected` es el username que el servidor acaba de rechazar. */
  async record(batchId: string, operations: readonly SyncOperation[], rejected: string): Promise<void> {
    await this.db.execute(
      `INSERT INTO vaulto_username_conflict (batch_id, operations_json, rejected_username, status, created_at)
       VALUES (?, ?, ?, 'blocked', ?)
       ON CONFLICT(batch_id) DO UPDATE SET status = 'blocked', rejected_username = excluded.rejected_username,
         chosen_username = NULL WHERE status <> 'applied'`,
      [batchId, JSON.stringify(operations), rejected, new Date().toISOString()],
    )
    await this.get(batchId, operations)
  }

  /** Solo reemplaza la elección de un conflicto abierto; nunca la de un lote ya aplicado. */
  async choose(batchId: string, username: string): Promise<boolean> {
    await this.db.execute(
      "UPDATE vaulto_username_conflict SET chosen_username = ?, status = 'chosen' WHERE batch_id = ? AND status IN ('blocked', 'chosen')",
      [username, batchId],
    )
    const row = await this.db.getOptional<{ status: string; chosen_username: string | null }>(
      'SELECT status, chosen_username FROM vaulto_username_conflict WHERE batch_id = ?', [batchId],
    )
    return row?.status === 'chosen' && row.chosen_username === username
  }

  async confirm(batchId: string): Promise<void> {
    await this.db.execute("UPDATE vaulto_username_conflict SET status = 'applied', confirmed_at = ? WHERE batch_id = ? AND status = 'chosen'", [new Date().toISOString(), batchId])
  }
}
