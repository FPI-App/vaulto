import { useRouter } from 'expo-router'
import { usePowerSync } from '@powersync/react-native'
import { useState } from 'react'

import { ModalHeader } from '@/components/ModalHeader'
import { Screen } from '@/components/Screen'
import { FormularioDeuda } from '@/features/deudas/FormularioDeuda'
import { crearDeuda, type DatosDeuda } from '@/features/deudas/data/deudasRepo'
import { useEspacioActual } from '@/lib/espacio/useEspacioActual'
import { haptics } from '@/lib/haptics'
import { showAlert } from '@/lib/ui/alert'
import { useConfirmarDescarte } from '@/lib/ui/useConfirmarDescarte'
import { mensajeError } from '@/lib/ui/mensajeError'

export default function NuevaDeudaScreen() {
  const router = useRouter()
  const { marcarCambios, marcarGuardado } = useConfirmarDescarte()
  const db = usePowerSync()
  const { espacioId } = useEspacioActual()
  const [guardando, setGuardando] = useState(false)

  async function guardar(datos: DatosDeuda) {
    if (!espacioId) {
      haptics.error()
      showAlert('Sin espacio', 'No hay un espacio activo todavía.')
      return
    }
    setGuardando(true)
    try {
      await crearDeuda(db, espacioId, datos)
      haptics.confirmar()
      marcarGuardado()
      router.back()
    } catch (error) {
      haptics.error()
      showAlert('No se pudo guardar', mensajeError(error, { accion: 'guardar la deuda' }))
      setGuardando(false)
    }
  }

  return (
    <Screen>
      <ModalHeader title="Nueva deuda" onClose={() => router.back()} />
      <FormularioDeuda onCambios={marcarCambios} guardando={guardando} ctaLabel="Crear deuda" onSubmit={guardar} />
    </Screen>
  )
}
