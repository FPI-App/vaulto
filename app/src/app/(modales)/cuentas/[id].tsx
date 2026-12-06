import { useLocalSearchParams, useRouter } from 'expo-router'
import { usePowerSync } from '@powersync/react-native'
import { useRef, useState } from 'react'
import Archive from 'lucide-react-native/icons/archive'
import ArchiveRestore from 'lucide-react-native/icons/archive-restore'
import Trash from 'lucide-react-native/icons/trash'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { formatMontoInput } from '@vaulto/shared'

import { Button } from '@/components/Button'
import { confirmar } from '@/components/DialogoConfirmacion'
import { ModalHeader } from '@/components/ModalHeader'
import { Screen } from '@/components/Screen'
import { useSnackbar } from '@/components/Snackbar'
import { Text } from '@/components/Text'
import {
  actualizarCuenta,
  archivarCuenta,
  eliminarCuenta,
  restaurarCuenta,
  type DatosCuenta,
} from '@/features/cuentas/data/cuentasRepo'
import { useCuenta } from '@/features/cuentas/data/useCuentas'
import { FormularioCuenta } from '@/features/cuentas/FormularioCuenta'
import { useEspacioActual } from '@/lib/espacio/useEspacioActual'
import { useTheme } from '@/theme'
import { haptics } from '@/lib/haptics'
import { showAlert } from '@/lib/ui/alert'
import { useConfirmarDescarte } from '@/lib/ui/useConfirmarDescarte'
import { mensajeError } from '@/lib/ui/mensajeError'

export default function EditarCuentaScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { marcarCambios, marcarGuardado } = useConfirmarDescarte()
  const db = usePowerSync()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { espacioId } = useEspacioActual()
  const { cuenta, cargando, error } = useCuenta(espacioId, id)
  const [guardando, setGuardando] = useState(false)
  const operacionPendiente = useRef(false)
  const { mostrar } = useSnackbar()

  async function ejecutarOperacion(
    operacion: () => Promise<void>,
    cerrar = false,
    tipo: 'guardar' | 'quitar' = 'guardar',
    alExito?: () => void,
  ) {
    if (!espacioId || !cuenta || operacionPendiente.current) return
    operacionPendiente.current = true
    setGuardando(true)
    try {
      await operacion()
      if (tipo === 'quitar') haptics.deshacer()
      else haptics.confirmar()
      if (cerrar) {
        marcarGuardado()
        router.back()
      }
      alExito?.()
    } catch (e) {
      haptics.error()
      showAlert('No se pudo guardar', mensajeError(e, { accion: 'guardar la cuenta' }))
    } finally {
      operacionPendiente.current = false
      setGuardando(false)
    }
  }

  function onSubmit(datos: DatosCuenta) {
    if (!espacioId) return
    void ejecutarOperacion(() => actualizarCuenta(db, espacioId, id, datos), true)
  }

  function toggleArchivar() {
    if (!cuenta || !espacioId) return
    if (cuenta.archivada === 1) {
      // Desarchivar no pide confirmación: no pierde nada.
      void ejecutarOperacion(() => archivarCuenta(db, espacioId, id, false), false, 'quitar')
      return
    }
    confirmar({
      titulo: 'Archivar cuenta',
      mensaje: 'Dejará de aparecer al registrar movimientos, pero conserva su historial. Puedes desarchivarla cuando quieras.',
      etiquetaConfirmar: 'Archivar',
      alConfirmar: () => {
        void ejecutarOperacion(() => archivarCuenta(db, espacioId, id, true), false, 'quitar', () =>
          mostrar({
            mensaje: 'Cuenta archivada',
            accion: {
              etiqueta: 'Deshacer',
              alPresionar: () => {
                archivarCuenta(db, espacioId, id, false).catch((e) =>
                  showAlert('No se pudo deshacer', mensajeError(e, { accion: 'desarchivar la cuenta' })),
                )
              },
            },
          }),
        )
      },
    })
  }

  function confirmarEliminar() {
    if (!cuenta || !espacioId || operacionPendiente.current) return
    confirmar({
      titulo: 'Eliminar cuenta',
      mensaje: '¿Seguro? Dejará de aparecer en tus movimientos.',
      etiquetaConfirmar: 'Eliminar',
      alConfirmar: () => {
        // Deshacer es real: el borrado es lógico (deleted_at) y restaurarCuenta lo revierte.
        void ejecutarOperacion(() => eliminarCuenta(db, espacioId, id), true, 'quitar', () =>
          mostrar({
            mensaje: 'Cuenta eliminada',
            accion: {
              etiqueta: 'Deshacer',
              alPresionar: () => {
                restaurarCuenta(db, espacioId, id).catch((e) =>
                  showAlert('No se pudo deshacer', mensajeError(e, { accion: 'restaurar la cuenta' })),
                )
              },
            },
          }),
        )
      },
    })
  }

  return (
    <Screen desdeOrigen>
      <ModalHeader title="Editar cuenta" onClose={() => router.back()} />
      {!cuenta ? (
        <View style={styles.center}>
          {cargando ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : (
            <Text tone="muted" style={{ textAlign: 'center' }}>
              {error ? 'No se pudo cargar la cuenta. Inténtalo de nuevo.' : 'Cuenta no encontrada en este espacio.'}
            </Text>
          )}
        </View>
      ) : (
        <>
          <FormularioCuenta
            onCambios={marcarCambios}
            key={`${espacioId}:${id}`}
            guardando={guardando}
            ctaLabel="Guardar cambios"
            onSubmit={onSubmit}
            inicial={{
              nombre: cuenta.nombre,
              tipo: cuenta.tipo,
              banco: cuenta.banco,
              saldoInicialTexto: formatMontoInput(cuenta.saldo_inicial),
            }}
          />
          <View style={styles.acciones}>
            <Button
              label={cuenta.archivada === 1 ? 'Desarchivar cuenta' : 'Archivar cuenta'}
              variant="secondary"
              icon={cuenta.archivada === 1 ? ArchiveRestore : Archive}
              disabled={guardando}
              onPress={toggleArchivar}
            />
            <Button
              label="Eliminar cuenta"
              variant="danger"
              icon={Trash}
              disabled={guardando}
              onPress={confirmarEliminar}
            />
          </View>
        </>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  acciones: { gap: 12, marginTop: 8, marginBottom: 24 },
})
