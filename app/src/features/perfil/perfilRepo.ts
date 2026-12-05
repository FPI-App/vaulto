import type { DatabaseWriter, QueryExecutor } from '@/lib/db/DatabaseWriter'

import { UsernameConflictStore } from '@/lib/sync/UsernameConflictStore'

import { normalizarDatosPerfil, normalizarUsername, type DatosPerfil } from './datosPerfil'

export async function comprobarUsername(tx: QueryExecutor, userId: string, username: string) {
  const ocupado = await tx.getOptional<{ id: string }>(
    'SELECT id FROM perfil WHERE lower(username) = ? AND id != ? LIMIT 1',
    [username, userId],
  )
  if (ocupado) throw new Error('Ese nombre de usuario ya está ocupado.')
}

/**
 * Resuelve un conflicto de username detectado al subir (otra cuenta ya lo usa). Elegir un nombre
 * actualiza el perfil local y la elección del lote en una sola transacción: el lote rechazado se
 * reenvía con ese nombre, conserva su identidad y no se descarta nada de la cola.
 */
export async function resolverConflictoUsername(db: DatabaseWriter, userId: string, batchId: string, username: string) {
  const elegido = normalizarUsername(username)
  await db.writeTransaction(async (tx) => {
    const conflicto = await tx.getOptional<{ status: string; rejected_username: string }>(
      'SELECT status, rejected_username FROM vaulto_username_conflict WHERE batch_id = ?', [batchId],
    )
    if (conflicto?.status !== 'blocked') throw new Error('Este conflicto ya no está pendiente.')
    if (elegido === conflicto.rejected_username) throw new Error('Ese nombre de usuario ya está ocupado.')
    await comprobarUsername(tx, userId, elegido)
    if (!await new UsernameConflictStore(tx).choose(batchId, elegido)) throw new Error('Este conflicto ya no está pendiente.')
    await tx.execute(
      'UPDATE perfil SET username = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
      [elegido, new Date().toISOString(), userId],
    )
  })
}

export async function guardarPerfil(db: DatabaseWriter, userId: string, datos: DatosPerfil) {
  const perfil = normalizarDatosPerfil(datos)
  await db.writeTransaction(async (tx) => {
    const existente = await tx.getOptional<{ id: string }>(
      'SELECT id FROM perfil WHERE id = ? AND deleted_at IS NULL', [userId],
    )
    if (!existente) throw new Error('No encontramos tu perfil. Completa el registro inicial.')
    await comprobarUsername(tx, userId, perfil.username)
    await tx.execute(
      `UPDATE perfil SET nombre = ?, apellido = ?, username = ?, foto_url = ?, descripcion = ?,
         ocupacion = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`,
      [perfil.nombre, perfil.apellido, perfil.username, perfil.foto_url, perfil.descripcion,
        perfil.ocupacion, new Date().toISOString(), userId],
    )
  })
}
