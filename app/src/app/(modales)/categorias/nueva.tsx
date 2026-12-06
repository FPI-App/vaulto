import { useLocalSearchParams, useRouter } from 'expo-router'
import { usePowerSync } from '@powersync/react-native'
import { useRef, useState } from 'react'

import type { TipoCategoria } from '@vaulto/shared'

import { ModalHeader } from '@/components/ModalHeader'
import { Screen } from '@/components/Screen'
import { crearCategoria, type DatosCategoria } from '@/features/categorias/data/categoriasRepo'
import { FormularioCategoria } from '@/features/categorias/FormularioCategoria'
import { useEspacioActual } from '@/lib/espacio/useEspacioActual'
import { haptics } from '@/lib/haptics'
import { showAlert } from '@/lib/ui/alert'
import { useConfirmarDescarte } from '@/lib/ui/useConfirmarDescarte'

export default function NuevaCategoriaScreen() {
  const router = useRouter()
  const { marcarCambios, marcarGuardado } = useConfirmarDescarte()
  const db = usePowerSync()
  const { espacioId } = useEspacioActual()
  const params = useLocalSearchParams<{ tipo?: string }>()
  const [tipo, setTipo] = useState<TipoCategoria>(params.tipo === 'ingreso' ? 'ingreso' : 'egreso')
  const [guardando, setGuardando] = useState(false)
  const pendiente = useRef(false)

  function onSubmit(datos: DatosCategoria) {
    if (pendiente.current) return
    if (!espacioId) {
      haptics.error()
      showAlert('Sin espacio', 'No hay un espacio activo todavía.')
      return
    }
    pendiente.current = true
    setGuardando(true)
    crearCategoria(db, espacioId, tipo, datos)
      .then(() => {
        haptics.confirmar()
        marcarGuardado()
        router.back()
      })
      .catch(() => {
        haptics.error()
        showAlert('No se pudo guardar', 'Revisa los datos e inténtalo de nuevo.')
      })
      .finally(() => {
        pendiente.current = false
        setGuardando(false)
      })
  }

  return (
    <Screen>
      <ModalHeader title="Nueva categoría" onClose={() => router.back()} />
      <FormularioCategoria
        onCambios={marcarCambios}
        tipo={tipo}
        onCambiarTipo={setTipo}
        guardando={guardando}
        ctaLabel="Crear categoría"
        onSubmit={onSubmit}
      />
    </Screen>
  )
}
