import { useLocalSearchParams, useRouter } from 'expo-router'
import { usePowerSync } from '@powersync/react-native'
import { useRef, useState } from 'react'
import Trash from 'lucide-react-native/icons/trash'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { esIconoCategoria } from '@vaulto/shared'

import { Button } from '@/components/Button'
import { ModalHeader } from '@/components/ModalHeader'
import { Screen } from '@/components/Screen'
import { Text } from '@/components/Text'
import {
  actualizarCategoria,
  eliminarCategoria,
  restaurarCategoria,
  type DatosCategoria,
} from '@/features/categorias/data/categoriasRepo'
import { useCategoria } from '@/features/categorias/data/useCategorias'
import { FormularioCategoria } from '@/features/categorias/FormularioCategoria'
import { useEspacioActual } from '@/lib/espacio/useEspacioActual'
import { useTheme } from '@/theme'
import { haptics } from '@/lib/haptics'
import { confirmar } from '@/components/DialogoConfirmacion'
import { useSnackbar } from '@/components/Snackbar'
import { showAlert } from '@/lib/ui/alert'
import { useConfirmarDescarte } from '@/lib/ui/useConfirmarDescarte'
import { mensajeError } from '@/lib/ui/mensajeError'

export default function EditarCategoriaScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { marcarCambios, marcarGuardado } = useConfirmarDescarte()
  const db = usePowerSync()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { espacioId } = useEspacioActual()
  const { categoria, cargando } = useCategoria(espacioId, id)
  const [guardando, setGuardando] = useState(false)
  const pendiente = useRef(false)
  const { mostrar } = useSnackbar()

  async function ejecutar(operacion: () => Promise<void>, eliminar = false, alExito?: () => void) {
    if (!espacioId || !categoria || pendiente.current) return
    pendiente.current = true
    setGuardando(true)
    try { await operacion(); if (eliminar) haptics.deshacer(); else haptics.confirmar(); marcarGuardado(); router.back(); alExito?.() } catch (e) {
      haptics.error()
      showAlert('No se pudo guardar', mensajeError(e, { accion: 'guardar la categoría' }))
    } finally { pendiente.current = false; setGuardando(false) }
  }

  function onSubmit(datos: DatosCategoria) {
    if (!espacioId) return
    void ejecutar(() => actualizarCategoria(db, espacioId, id, datos))
  }

  function confirmarEliminar() {
    if (!espacioId || pendiente.current) return
    confirmar({
      titulo: 'Eliminar categoría',
      mensaje: 'Los movimientos que la usan se conservan, pero ya no podrás elegirla en movimientos nuevos.',
      etiquetaConfirmar: 'Eliminar',
      alConfirmar: () => {
        // Deshacer es real: el borrado es lógico (deleted_at) y restaurarCategoria lo revierte.
        void ejecutar(() => eliminarCategoria(db, espacioId, id), true, () =>
          mostrar({
            mensaje: 'Categoría eliminada',
            accion: {
              etiqueta: 'Deshacer',
              alPresionar: () => {
                restaurarCategoria(db, espacioId, id).catch((e) =>
                  showAlert('No se pudo deshacer', mensajeError(e, { accion: 'restaurar la categoría' })),
                )
              },
            },
          }),
        )
      },
    })
  }

  return (
    <Screen>
      <ModalHeader title="Editar categoría" onClose={() => router.back()} />
      {!categoria ? (
        <View style={styles.center}>
          {cargando ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : (
            <Text tone="muted">
              Categoría no encontrada.
            </Text>
          )}
        </View>
      ) : (
        <>
          <FormularioCategoria
            onCambios={marcarCambios}
            key={`${espacioId}:${id}`}
            tipo={categoria.tipo}
            guardando={guardando}
            ctaLabel="Guardar cambios"
            onSubmit={onSubmit}
            inicial={{
              nombre: categoria.nombre,
              icono: esIconoCategoria(categoria.icono) ? categoria.icono : undefined,
              color: categoria.color ?? undefined,
            }}
          />
          <View style={styles.eliminar}>
            <Button label="Eliminar categoría" variant="danger" icon={Trash} onPress={confirmarEliminar} />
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
