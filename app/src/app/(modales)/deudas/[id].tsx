import { useLocalSearchParams, useRouter } from 'expo-router'
import { usePowerSync } from '@powersync/react-native'
import { useEffect, useRef, useState } from 'react'
import { ScrollView, View } from 'react-native'
import ArrowDownLeft from 'lucide-react-native/icons/arrow-down-left'
import ArrowUpRight from 'lucide-react-native/icons/arrow-up-right'
import CircleCheck from 'lucide-react-native/icons/circle-check'
import Pencil from 'lucide-react-native/icons/pencil'
import { etiquetaVencimiento, formatCOP, formatMontoInput, normalizarMontoInput } from '@vaulto/shared'

import { Amount } from '@/components/Amount'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { confirmar } from '@/components/DialogoConfirmacion'
import { EntradaMonto } from '@/components/EntradaMonto'
import { useSnackbar } from '@/components/Snackbar'
import { IconBadge } from '@/components/IconBadge'
import { ListRow } from '@/components/ListRow'
import { Text } from '@/components/Text'
import { Field } from '@/components/Field'
import { ModalHeader } from '@/components/ModalHeader'
import { Celebracion } from '@/components/motion/Celebracion'
import { Screen } from '@/components/Screen'
import { FormularioDeuda } from '@/features/deudas/FormularioDeuda'
import { actualizarDeuda, eliminarDeuda, registrarAbono, restaurarDeuda } from '@/features/deudas/data/deudasRepo'
import { useDeuda } from '@/features/deudas/data/useDeudas'
import { useTheme } from '@/theme'
import { haptics } from '@/lib/haptics'
import { showAlert } from '@/lib/ui/alert'
import { useConfirmarDescarte } from '@/lib/ui/useConfirmarDescarte'
import { mensajeError } from '@/lib/ui/mensajeError'

export default function DeudaDetalleScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { marcarCambios, marcarGuardado } = useConfirmarDescarte()
  const db = usePowerSync()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { deuda, abonos, cargando, error, espacioId } = useDeuda(id)
  const [editando, setEditando] = useState(false)
  const [abono, setAbono] = useState('')
  const [notaAbono, setNotaAbono] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [formSucio, setFormSucio] = useState(false)
  const { mostrar } = useSnackbar()
  const submitting = useRef(false)
  // Celebra solo la transición a «saldada» mientras la pantalla está abierta, no al abrir una deuda ya saldada.
  const estadoPrevio = useRef(deuda?.estado)
  const [celebrando, setCelebrando] = useState(false)
  const estadoActual = deuda?.estado
  // Cambios sin guardar: el formulario de edición o un abono a medio escribir.
  const sucio = formSucio || abono !== '' || notaAbono.trim() !== ''
  useEffect(() => {
    marcarCambios(sucio)
  }, [sucio, marcarCambios])
  useEffect(() => {
    if (estadoPrevio.current && estadoPrevio.current !== 'saldada' && estadoActual === 'saldada') setCelebrando(true)
    estadoPrevio.current = estadoActual
  }, [estadoActual])

  if (cargando || error || !deuda || !espacioId) {
    return (
      <Screen desdeOrigen>
        <ModalHeader title="Deuda" onClose={() => router.back()} />
        <Text tone="muted" style={{ marginTop: theme.space.xl }}>
          {error ? 'No pudimos consultar esta deuda. Vuelve a abrir la pantalla para reintentar.' : cargando ? 'Cargando…' : 'No encontramos esta deuda.'}
        </Text>
      </Screen>
    )
  }

  const deudaActual = deuda
  const espacioActual = espacioId

  async function registrar() {
    if (submitting.current) return
    const monto = normalizarMontoInput(abono)
    if (!monto || Number(monto) <= 0) {
      haptics.error()
      showAlert('Abono inválido', 'Escribe un monto mayor que cero.')
      return
    }
    submitting.current = true
    setGuardando(true)
    try {
      await registrarAbono(db, espacioActual, deudaActual.id, monto, notaAbono)
      haptics.confirmar()
      setAbono('')
      setNotaAbono('')
    } catch (error) {
      haptics.error()
      showAlert('No se pudo registrar el abono', mensajeError(error, { accion: 'registrar el abono' }))
    } finally {
      submitting.current = false
      setGuardando(false)
    }
  }

  async function guardarCambios(datos: Parameters<typeof actualizarDeuda>[3]) {
    if (submitting.current) return
    submitting.current = true
    setGuardando(true)
    try {
      await actualizarDeuda(db, espacioActual, deudaActual.id, datos)
      haptics.confirmar()
      setEditando(false)
    } catch (error) {
      haptics.error()
      showAlert('No se pudo actualizar', mensajeError(error, { accion: 'actualizar la deuda' }))
    } finally {
      submitting.current = false
      setGuardando(false)
    }
  }

  function confirmarEliminar() {
    confirmar({
      titulo: 'Eliminar deuda',
      mensaje: 'Se ocultará de la lista; sus datos se conservan para sincronizar.',
      etiquetaConfirmar: 'Eliminar',
      alConfirmar: () => {
        eliminarDeuda(db, espacioActual, deudaActual.id)
          .then(() => {
            haptics.deshacer()
            marcarGuardado()
            router.back()
            // Deshacer es real: el borrado es lógico (deleted_at); sus abonos no se tocan y restaurarDeuda lo revierte.
            mostrar({
              mensaje: 'Deuda eliminada',
              accion: {
                etiqueta: 'Deshacer',
                alPresionar: () => {
                  restaurarDeuda(db, espacioActual, deudaActual.id).catch((error) =>
                    showAlert('No se pudo deshacer', mensajeError(error, { accion: 'restaurar la deuda' })),
                  )
                },
              },
            })
          })
          .catch((error) => {
            haptics.error()
            showAlert('No se pudo eliminar', mensajeError(error, { accion: 'eliminar la deuda' }))
          })
      },
    })
  }

  const meDeben = deuda.direccion === 'me_deben'
  const inicial = Number(deuda.monto_inicial)
  const progreso =
    deuda.saldo_pendiente !== null && inicial > 0
      ? Math.min(1, Math.max(0, (inicial - Number(deuda.saldo_pendiente)) / inicial))
      : null

  return (
    <Screen desdeOrigen>
      <ModalHeader title={editando && deuda.estado !== 'conflicto' ? 'Editar deuda' : 'Detalle de deuda'} onClose={() => router.back()} />
      {editando && deuda.estado !== 'conflicto' ? (
        <FormularioDeuda
          onCambios={setFormSucio}
          inicial={{ ...deuda, monto_inicial: formatMontoInput(deuda.monto_inicial) }}
          guardando={guardando}
          ctaLabel="Guardar cambios"
          onSubmit={guardarCambios}
        />
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: theme.space.sm, paddingBottom: theme.space['4xl'] }}
        >
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space.md }}>
              <IconBadge
                icon={deuda.estado === 'saldada' ? CircleCheck : meDeben ? ArrowDownLeft : ArrowUpRight}
                color={deuda.estado === 'saldada' ? theme.colors.financial.success : theme.colors.financial.debt}
              />
              <View style={{ flex: 1 }}>
                <Text variant="label" tone="muted">
                  {meDeben ? 'Te debe' : 'Le debes a'}
                </Text>
                <Text variant="h3" numberOfLines={1}>
                  {deuda.contraparte}
                </Text>
              </View>
            </View>
            <View style={{ marginTop: theme.space.xl }}>
              {deuda.saldo_pendiente === null ? (
                <Text variant="h2" tone="muted">
                  Saldo por revisar
                </Text>
              ) : (
                <Amount
                  value={deuda.saldo_pendiente}
                  currency={deuda.currency}
                  variant="display"
                  tone={deuda.estado === 'saldada' ? 'success' : 'debt'}
                  adjustsFontSizeToFit
                  animado
                />
              )}
              <Text tone="muted" style={{ marginTop: theme.space.xs }}>
                {deuda.estado === 'conflicto'
                  ? 'Esta deuda requiere revisión'
                  : deuda.estado === 'saldada'
                    ? 'Deuda saldada'
                    : 'Saldo pendiente'}
                {deuda.fecha_limite && deuda.estado !== 'saldada' ? ` · ${etiquetaVencimiento(deuda.fecha_limite)}` : ''}
              </Text>
            </View>
            {progreso !== null ? (
              <View style={{ marginTop: theme.space.xl }}>
                <View
                  accessibilityRole="progressbar"
                  accessibilityLabel={`Pagado ${Math.round(progreso * 100)} por ciento`}
                  style={{
                    height: theme.component.progress.height,
                    borderRadius: theme.radius.full,
                    backgroundColor: theme.colors.surface2,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      height: theme.component.progress.height,
                      width: `${Math.round(progreso * 100)}%`,
                      borderRadius: theme.radius.full,
                      backgroundColor: deuda.estado === 'saldada' ? theme.colors.financial.success : theme.colors.financial.debt,
                    }}
                  />
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: theme.space.sm, gap: theme.space.md }}>
                  <Text variant="caption" tone="muted">
                    Pagado {Math.round(progreso * 100)} %
                  </Text>
                  <Amount value={deuda.monto_inicial} currency={deuda.currency} variant="caption" tone="muted" accessibilityLabel={`de ${formatCOP(deuda.monto_inicial, deuda.currency)}`} />
                </View>
              </View>
            ) : null}
          </Card>
          {deuda.conflicto ? (
            <Text accessibilityRole="alert" style={{ marginTop: theme.space.lg }}>
              {deuda.conflicto}
            </Text>
          ) : null}
          {deuda.nota ? (
            <Text tone="muted" style={{ marginTop: theme.space.lg }}>
              {deuda.nota}
            </Text>
          ) : null}
          {deuda.estado === 'activa' ? (
            <Card style={{ marginTop: theme.space.xl }}>
              <Text variant="h3" heading={2} style={{ marginBottom: theme.space.lg }}>
                Registrar abono
              </Text>
              <EntradaMonto label="Monto del abono" value={abono} onChange={setAbono} tipo="deuda" editable={!guardando} />
              <Field label="Nota del abono (opcional)" value={notaAbono} onChangeText={setNotaAbono} multiline maxLength={500} editable={!guardando} />
              <Button label="Aplicar abono" onPress={registrar} loading={guardando} />
            </Card>
          ) : null}
          <Text variant="h3" heading={2} style={{ marginTop: theme.space['2xl'], marginBottom: theme.space.md }}>
            Historial de abonos
          </Text>
          <Card padded={false} style={{ paddingHorizontal: theme.space.lg }}>
            {abonos.length === 0 ? (
              <Text tone="muted" style={{ paddingVertical: theme.space.lg }}>
                Aún no has registrado abonos.
              </Text>
            ) : (
              abonos.map((pago, i) => (
                <ListRow
                  key={pago.id}
                  divider={i < abonos.length - 1}
                  title={new Date(pago.fecha).toLocaleDateString('es-CO')}
                  subtitle={pago.nota ?? undefined}
                  trailing={<Amount value={pago.monto} currency={pago.currency} variant="bodyLg" />}
                />
              ))
            )}
          </Card>
          <View style={{ gap: theme.space.md, marginTop: theme.space['2xl'] }}>
            <Button label="Editar" variant="secondary" icon={Pencil} onPress={() => setEditando(true)} disabled={guardando || deuda.estado === 'conflicto'} />
            <Button label="Eliminar" variant="danger" onPress={confirmarEliminar} disabled={guardando || deuda.estado === 'conflicto'} />
          </View>
        </ScrollView>
      )}
      {celebrando ? <Celebracion onTerminar={() => setCelebrando(false)} /> : null}
    </Screen>
  )
}
