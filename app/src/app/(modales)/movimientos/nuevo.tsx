import { useRouter } from 'expo-router'
import { usePowerSync } from '@powersync/react-native'
import { useEffect, useRef, useState } from 'react'
import { StyleSheet } from 'react-native'
import { formatCOP } from '@vaulto/shared'
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated'

import { CheckExito, DURACION_CHECK } from '@/components/motion/CheckExito'
import { ModalHeader } from '@/components/ModalHeader'
import { Screen } from '@/components/Screen'
import { useSnackbar } from '@/components/Snackbar'
import { crearMovimiento, type DatosMovimiento } from '@/features/movimientos/data/movimientosRepo'
import { FormularioMovimiento } from '@/features/movimientos/FormularioMovimiento'
import { useEspacioActual } from '@/lib/espacio/useEspacioActual'
import { haptics } from '@/lib/haptics'
import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { showAlert } from '@/lib/ui/alert'
import { useConfirmarDescarte } from '@/lib/ui/useConfirmarDescarte'
import { mensajeError } from '@/lib/ui/mensajeError'
import { useTheme } from '@/theme'
import { timings } from '@/theme/motion'
import { withAlpha } from '@/components/IconBadge'

export default function NuevoMovimientoScreen() {
  const router = useRouter()
  const { marcarCambios, marcarGuardado } = useConfirmarDescarte()
  const db = usePowerSync()
  const { espacioId } = useEspacioActual()
  const theme = useTheme()
  const { reducir } = useMotionPreference()
  const [guardando, setGuardando] = useState(false)
  const [guardado, setGuardado] = useState(false)
  const { mostrar } = useSnackbar()
  // Lo que se confirma al cerrar: «Gasto registrado · $ 86.400».
  const resumen = useRef<string | null>(null)

  // Tras el check de éxito (trazo + un respiro) se cierra el formulario; el aviso
  // aparece ya sobre la lista, para que no se superponga con el check.
  useEffect(() => {
    if (!guardado) return
    const id = setTimeout(() => {
      marcarGuardado()
      router.back()
      if (resumen.current) mostrar({ mensaje: resumen.current })
    }, reducir ? timings.base + 100 : DURACION_CHECK + 200)
    return () => clearTimeout(id)
  }, [guardado, reducir, router, mostrar, marcarGuardado])

  function onSubmit(datos: DatosMovimiento) {
    if (!espacioId) {
      haptics.error()
      showAlert('Sin espacio', 'No hay un espacio activo todavía.')
      return
    }
    setGuardando(true)
    crearMovimiento(db, espacioId, datos)
      .then(() => {
        haptics.confirmar()
        const que = datos.tipo === 'egreso' ? 'Gasto registrado' : datos.tipo === 'ingreso' ? 'Ingreso registrado' : 'Transferencia registrada'
        resumen.current = `${que} · ${formatCOP(datos.monto)}`
        setGuardado(true)
      })
      .catch((e) => {
        haptics.error()
        showAlert('No se pudo guardar', mensajeError(e, { accion: datos.tipo === 'egreso' ? 'guardar el gasto' : datos.tipo === 'ingreso' ? 'guardar el ingreso' : 'guardar la transferencia' }))
        setGuardando(false)
      })
  }

  return (
    <Screen>
      <ModalHeader title="Nuevo movimiento" onClose={() => router.back()} />
      <FormularioMovimiento onCambios={marcarCambios} espacioId={espacioId} guardando={guardando} ctaLabel="Guardar" onSubmit={onSubmit} />
      {guardado ? (
        <Animated.View
          accessibilityLabel="Movimiento guardado"
          accessibilityRole="alert"
          accessible
          entering={FadeIn.duration(timings.rapida).reduceMotion(ReduceMotion.Never)}
          style={[styles.exito, { backgroundColor: withAlpha(theme.colors.bg, 0.94) }]}
        >
          {/* El háptico de confirmación ya se dispara al guardar. */}
          <CheckExito />
        </Animated.View>
      ) : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  exito: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
})
