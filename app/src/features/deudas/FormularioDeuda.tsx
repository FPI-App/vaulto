import { useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { normalizarMontoInput } from '@vaulto/shared'

import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { EntradaMonto } from '@/components/EntradaMonto'
import { Field } from '@/components/Field'
import { SelectorFecha } from '@/components/SelectorFecha'
import { SegmentedControl } from '@/components/SegmentedControl'
import { Text } from '@/components/Text'
import { useTheme } from '@/theme'

import type { DatosDeuda } from './data/deudasRepo'
import { haptics } from '@/lib/haptics'
import { hayCambios } from '@/lib/ui/cambios'
import { showAlert } from '@/lib/ui/alert'
import { montoParaGuardar, separarEntradaInicial } from '@/lib/ui/monto'

export function FormularioDeuda({
  inicial,
  guardando,
  ctaLabel,
  onSubmit,
  onCambios,
}: {
  inicial?: Partial<DatosDeuda>
  guardando: boolean
  ctaLabel: string
  onSubmit: (datos: DatosDeuda) => void
  /** Avisa si hay cambios sin guardar (para confirmar al descartar). */
  onCambios?: (hay: boolean) => void
}) {
  const theme = useTheme()
  const [direccion, setDireccion] = useState<DatosDeuda['direccion']>(inicial?.direccion ?? 'yo_debo')
  const [contraparte, setContraparte] = useState(inicial?.contraparte ?? '')
  // Solo dígitos (pesos enteros); los centavos de una deuda existente se conservan si no se toca el monto.
  const [monto, setMonto] = useState(() => separarEntradaInicial(inicial?.monto_inicial).digitos)
  const [fechaLimite, setFechaLimite] = useState(inicial?.fecha_limite ?? '')
  const [prioridad, setPrioridad] = useState(String(inicial?.prioridad ?? 0))
  const [nota, setNota] = useState(inicial?.nota ?? '')

  const [base] = useState(() => ({
    direccion: inicial?.direccion ?? 'yo_debo',
    contraparte: inicial?.contraparte ?? '',
    monto: separarEntradaInicial(inicial?.monto_inicial).digitos,
    fechaLimite: inicial?.fecha_limite ?? '',
    prioridad: String(inicial?.prioridad ?? 0),
    nota: inicial?.nota ?? '',
  }))
  const sucio = hayCambios({ direccion, contraparte, monto, fechaLimite, prioridad, nota }, base)
  useEffect(() => {
    onCambios?.(sucio)
    return () => onCambios?.(false)
  }, [sucio, onCambios])

  function submit() {
    const montoNormalizado = monto ? normalizarMontoInput(montoParaGuardar(monto, inicial?.monto_inicial)) : null
    if (!contraparte.trim() || !montoNormalizado || Number(montoNormalizado) <= 0) {
      haptics.error()
      showAlert('Revisa los datos', 'Escribe la contraparte y un monto mayor que cero.')
      return
    }
    const fecha = fechaLimite.trim()
    if (fecha && (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(`${fecha}T00:00:00Z`)) || new Date(`${fecha}T00:00:00Z`).toISOString().slice(0, 10) !== fecha)) {
      haptics.error()
      showAlert('Fecha inválida', 'Elige una fecha del calendario.')
      return
    }
    const nivel = Number(prioridad)
    if (!prioridad.trim() || !Number.isInteger(nivel) || nivel < 0 || nivel > 5) {
      haptics.error()
      showAlert('Prioridad inválida', 'Elige un valor entre 0 y 5.')
      return
    }
    onSubmit({
      direccion,
      contraparte: contraparte.trim(),
      monto_inicial: montoNormalizado,
      fecha_limite: fecha || null,
      prioridad: nivel,
      nota: nota.trim() || null,
    })
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingVertical: theme.space.lg, paddingBottom: theme.space['3xl'] }}
    >
      <Card>
        <View style={{ marginBottom: theme.space.lg }}>
          <Text variant="label" tone="muted" style={{ marginBottom: theme.space.xs }}>
            Dirección
          </Text>
          <SegmentedControl
            value={direccion}
            onChange={setDireccion}
            options={[
              { value: 'yo_debo', label: 'Yo debo' },
              { value: 'me_deben', label: 'Me deben' },
            ]}
          />
        </View>
        <Field label="Persona o entidad" value={contraparte} onChangeText={setContraparte} placeholder="Ej. Laura" />
        <EntradaMonto label="Monto inicial" value={monto} onChange={setMonto} tipo="deuda" />
        <SelectorFecha label="Fecha límite (opcional)" value={fechaLimite} onChange={setFechaLimite} opcional />
        <Field label="Prioridad (0 a 5)" value={prioridad} onChangeText={setPrioridad} keyboardType="number-pad" />
        <Field label="Nota (opcional)" value={nota} onChangeText={setNota} placeholder="Detalle" multiline />
      </Card>
      <View style={{ marginTop: theme.space.xl }}>
        <Button label={ctaLabel} onPress={submit} loading={guardando} />
      </View>
    </ScrollView>
  )
}
