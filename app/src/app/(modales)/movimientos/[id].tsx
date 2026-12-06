import { useLocalSearchParams, useRouter } from 'expo-router'
import { usePowerSync } from '@powersync/react-native'
import { useState } from 'react'
import Trash from 'lucide-react-native/icons/trash'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { formatMontoInput } from '@vaulto/shared'

import { Amount } from '@/components/Amount'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { confirmar } from '@/components/DialogoConfirmacion'
import { ModalHeader } from '@/components/ModalHeader'
import { Screen } from '@/components/Screen'
import { useSnackbar } from '@/components/Snackbar'
import { Text } from '@/components/Text'
import {
  actualizarMovimiento,
  eliminarMovimiento,
  restaurarMovimiento,
  type DatosMovimiento,
} from '@/features/movimientos/data/movimientosRepo'
import { useMovimiento } from '@/features/movimientos/data/useMovimientos'
import { etiquetaDia, parseFecha } from '@/features/movimientos/fechas'
import { FormularioMovimiento } from '@/features/movimientos/FormularioMovimiento'
import { useEspacioActual } from '@/lib/espacio/useEspacioActual'
import { useTheme } from '@/theme'
import { haptics } from '@/lib/haptics'
import { showAlert } from '@/lib/ui/alert'
import { useConfirmarDescarte } from '@/lib/ui/useConfirmarDescarte'
import { mensajeError } from '@/lib/ui/mensajeError'

export default function EditarMovimientoScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { marcarCambios, marcarGuardado } = useConfirmarDescarte()
  const db = usePowerSync()
  const { espacioId } = useEspacioActual()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { movimiento, cargando } = useMovimiento(espacioId, id)
  const [guardando, setGuardando] = useState(false)
  const { mostrar } = useSnackbar()

  function onSubmit(datos: DatosMovimiento) {
    if (!espacioId) return
    setGuardando(true)
    actualizarMovimiento(db, espacioId, id, datos)
      .then(() => {
        haptics.confirmar()
        marcarGuardado()
        router.back()
      })
      .catch((e) => {
        haptics.error()
        showAlert('No se pudo guardar', mensajeError(e, { accion: 'guardar los cambios' }))
        setGuardando(false)
      })
  }

  function confirmarEliminar() {
    if (!espacioId) return
    confirmar({
      titulo: 'Eliminar movimiento',
      mensaje: 'Los saldos de las cuentas se recalculan sin él.',
      etiquetaConfirmar: 'Eliminar',
      alConfirmar: () => {
        eliminarMovimiento(db, espacioId, id)
          .then(() => {
            haptics.deshacer()
            marcarGuardado()
            router.back()
            // Deshacer es real: el borrado es lógico (deleted_at) y restaurarMovimiento lo revierte.
            mostrar({
              mensaje: 'Movimiento eliminado',
              accion: {
                etiqueta: 'Deshacer',
                alPresionar: () => {
                  restaurarMovimiento(db, espacioId, id).catch((e) =>
                    showAlert('No se pudo deshacer', mensajeError(e, { accion: 'restaurar el movimiento' })),
                  )
                },
              },
            })
          })
          .catch((e) => {
            haptics.error()
            showAlert('No se pudo eliminar', mensajeError(e, { accion: 'eliminar el movimiento' }))
          })
      },
    })
  }

  return (
    <Screen desdeOrigen>
      <ModalHeader
        title={movimiento?.pago_id ? 'Abono de deuda' : 'Editar movimiento'}
        onClose={() => router.back()}
      />
      {!movimiento ? (
        <View style={styles.center}>
          {cargando ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : (
            <Text tone="muted">
              Movimiento no encontrado.
            </Text>
          )}
        </View>
      ) : movimiento.pago_id ? (
        // Lo creó Deudas al registrar un abono: se edita desde la deuda, no aquí.
        <Card style={{ gap: theme.space.sm, marginTop: theme.space.lg }}>
          <Text variant="label" tone="muted">
            Abono de deuda
          </Text>
          <Amount value={movimiento.monto} kind="debt" variant="display" adjustsFontSizeToFit />
          <Text tone="muted">
            {etiquetaDia(parseFecha(movimiento.fecha))}
            {movimiento.nota ? ` · ${movimiento.nota}` : ''}
          </Text>
          <Text style={{ marginTop: theme.space.md }}>
            Este movimiento se generó al registrar un abono. Para cambiarlo o anularlo, hazlo desde la deuda.
          </Text>
        </Card>
      ) : (
        <>
          <FormularioMovimiento
            onCambios={marcarCambios}
            espacioId={espacioId}
            guardando={guardando}
            ctaLabel="Guardar cambios"
            onSubmit={onSubmit}
            inicial={{
              tipo: movimiento.tipo,
              montoTexto: formatMontoInput(movimiento.monto),
              cuenta_id: movimiento.cuenta_id,
              cuenta_destino_id: movimiento.cuenta_destino_id,
              categoria_id: movimiento.categoria_id,
              fecha: parseFecha(movimiento.fecha),
              nota: movimiento.nota,
            }}
          />
          <View style={styles.eliminar}>
            <Button label="Eliminar movimiento" variant="danger" icon={Trash} onPress={confirmarEliminar} />
          </View>
        </>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  eliminar: { marginTop: 8, marginBottom: 24 },
})
