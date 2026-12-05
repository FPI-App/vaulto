import { SyncUploadError } from './SyncUploadError'

/** Subconjunto de PowerSyncDatabase que usa el reintento; permite probarlo sin nativo. */
export interface SubidaReintentable {
  currentStatus: { connected: boolean; uploading: boolean; uploadError?: Error }
  syncStreamImplementation?: { triggerCrudUpload(): void } | undefined
  registerListener(listener: { statusChanged?: (status: { connected: boolean }) => void }): () => void
}

// Errores que esperan una acción del usuario o una actualización: no se despiertan solos.
const ESPERAN_ACCION = new Set<SyncUploadError['code']>(['conflict', 'username', 'protocol', 'backend'])

/**
 * Despierta el bucle de subida del SDK (buffer de un evento, bajo el lock CRUD, mismo batchId).
 * No reenvía nada por su cuenta: solo evita esperar al siguiente evento CRUD o a la reconexión.
 */
export function reintentarSubida(db: SubidaReintentable): boolean {
  const { connected, uploading, uploadError } = db.currentStatus
  if (!connected || uploading) return false
  if (uploadError instanceof SyncUploadError && ESPERAN_ACCION.has(uploadError.code)) return false
  const sync = db.syncStreamImplementation
  if (!sync) return false
  sync.triggerCrudUpload()
  return true
}

/** Reintenta al pasar a conectado y cada vez que se invoca el retorno (p. ej. app en primer plano). */
export function vigilarReintentoSubida(db: SubidaReintentable): { alVolver(): void; detener(): void } {
  let estabaConectado = db.currentStatus.connected
  const detener = db.registerListener({
    statusChanged: (status) => {
      const ahora = status.connected
      if (ahora && !estabaConectado) reintentarSubida(db)
      estabaConectado = ahora
    },
  })
  return { alVolver: () => { reintentarSubida(db) }, detener }
}
