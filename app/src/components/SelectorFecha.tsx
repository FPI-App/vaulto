import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import Calendar from 'lucide-react-native/icons/calendar'
import { createElement, useState, type ComponentType } from 'react'
import { Platform, StyleSheet, View } from 'react-native'

import {
  atajoActivo,
  claveDeFecha,
  ETIQUETAS_ATAJO,
  fechaDeAtajo,
  fechaDeClave,
  formatearClave,
  type AtajoFecha,
} from '@/lib/ui/fechaSelector'
import { haptics } from '@/lib/haptics'
import { useTheme } from '@/theme'
import { Chips } from './Chips'
import { PressableScale } from './PressableScale'
import { Text } from './Text'

type OpcionChip = AtajoFecha | 'sin'

/**
 * Selector de fecha de calendario. Reemplaza el campo manual AAAA-MM-DD. El
 * valor es la clave `'AAAA-MM-DD'` (`''` = sin fecha) que ya esperan los repos.
 *
 * - Toque en la caja: calendario nativo (Android: diálogo; iOS: calendario en
 *   línea; web: `<input type="date">` del navegador).
 * - Chips rápidos: Hoy, En 7 días, Fin de mes y, si `opcional`, Sin fecha.
 * - Se muestra con formato es-CO («dom, 13 dic 2026»).
 */
export function SelectorFecha({
  label,
  value,
  onChange,
  opcional = false,
  error,
}: {
  label: string
  value: string
  onChange: (clave: string) => void
  opcional?: boolean
  error?: string | null
}) {
  const theme = useTheme()
  const [verIOS, setVerIOS] = useState(false)
  const fecha = fechaDeClave(value)
  const texto = formatearClave(value)

  function abrirCalendario() {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: fecha ?? new Date(),
        mode: 'date',
        onChange: (evento, elegida) => {
          if (evento.type === 'set' && elegida) {
            haptics.seleccion()
            onChange(claveDeFecha(elegida))
          }
        },
      })
    } else {
      setVerIOS((v) => !v)
    }
  }

  const activa: OpcionChip | null = value === '' ? (opcional ? 'sin' : null) : atajoActivo(value)
  const opciones: { value: OpcionChip; label: string }[] = [
    { value: 'hoy', label: ETIQUETAS_ATAJO.hoy },
    { value: 'en7dias', label: ETIQUETAS_ATAJO.en7dias },
    { value: 'finDeMes', label: ETIQUETAS_ATAJO.finDeMes },
    ...(opcional ? [{ value: 'sin' as const, label: 'Sin fecha' }] : []),
  ]

  return (
    <View style={{ marginBottom: theme.component.field.marginBottom }}>
      <Text variant="label" tone="muted" style={{ marginBottom: theme.space.sm }}>
        {label}
      </Text>
      {Platform.OS === 'web' ? (
        // Web: el selector del navegador. Los tipos de RN no incluyen elementos DOM.
        createElement('input' as unknown as ComponentType<Record<string, unknown>>, {
          type: 'date',
          value,
          'aria-label': label,
          onChange: (e: { target: { value: string } }) => onChange(e.target.value),
          style: {
            minHeight: theme.component.fecha.minHeight,
            borderRadius: theme.radius.sm,
            border: `${theme.component.field.borderWidth}px solid ${error ? theme.colors.financial.expense : theme.colors.border}`,
            padding: `0 ${theme.component.field.paddingX}px`,
            background: theme.colors.surface,
            color: theme.colors.text,
            font: 'inherit',
          },
        })
      ) : (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${texto || 'sin fecha'}`}
          accessibilityHint="Abre el calendario"
          onPress={abrirCalendario}
          style={[
            styles.caja,
            {
              minHeight: theme.component.fecha.minHeight,
              borderRadius: theme.radius.sm,
              borderColor: error ? theme.colors.financial.expense : theme.colors.border,
              borderWidth: error ? theme.component.field.borderWidthActive : theme.component.field.borderWidth,
              paddingHorizontal: theme.component.field.paddingX,
              backgroundColor: theme.colors.surface,
              gap: theme.space.md,
            },
          ]}
        >
          <Calendar size={theme.component.button.iconSize} color={theme.colors.textMuted} strokeWidth={2} />
          <Text variant="bodyLg" tone={texto ? 'default' : 'muted'} style={styles.texto}>
            {texto || 'Elegir fecha'}
          </Text>
        </PressableScale>
      )}
      {Platform.OS === 'ios' && verIOS ? (
        <DateTimePicker
          value={fecha ?? new Date()}
          mode="date"
          display="inline"
          locale="es-CO"
          onChange={(evento, elegida) => {
            if (evento.type === 'set' && elegida) onChange(claveDeFecha(elegida))
            setVerIOS(false)
          }}
        />
      ) : null}
      <View style={{ marginTop: theme.space.sm }}>
        <Chips<OpcionChip>
          accessibilityLabel={`${label}: atajos`}
          value={activa}
          onChange={(opcion) => onChange(opcion === 'sin' ? '' : fechaDeAtajo(opcion))}
          options={opciones}
        />
      </View>
      {error ? (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" variant="caption" tone="expense" style={{ marginTop: theme.space.xs }}>
          {error}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  caja: { flexDirection: 'row', alignItems: 'center' },
  texto: { flex: 1 },
})
