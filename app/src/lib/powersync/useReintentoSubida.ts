import type { PowerSyncDatabase } from '@powersync/react-native'
import { useEffect } from 'react'
import { AppState } from 'react-native'

import { vigilarReintentoSubida, type SubidaReintentable } from '@/lib/sync/reintentoSubida'

/** Reactiva la subida pendiente al reconectar el stream o al volver la app a primer plano (#25). */
export function useReintentoSubida(db: PowerSyncDatabase) {
  useEffect(() => {
    const vigia = vigilarReintentoSubida(db as unknown as SubidaReintentable)
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') vigia.alVolver() })
    return () => { sub.remove(); vigia.detener() }
  }, [db])
}
