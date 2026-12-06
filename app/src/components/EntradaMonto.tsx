import { useState } from 'react'
import { Platform, TextInput, View } from 'react-native'

import { aplicarCambio, formatearDigitos, lecturaMonto } from '@/lib/ui/monto'
import { useTheme } from '@/theme'
import { Text } from './Text'

export type TipoMonto = 'neutral' | 'ingreso' | 'egreso' | 'deuda'

/**
 * Campo de monto en COP (pesos enteros). Acepta SOLO dígitos (teclado numérico,
 * sin «.» ni «,») y formatea en vivo como `$ 1.250.000`. El estado es un string
 * de dígitos (`'1250000'`), nunca un float: para guardar, páselo por
 * `normalizarMontoInput` (→ `'1250000.00'`) o `montoParaGuardar` al editar un
 * registro existente (conserva centavos si no se tocó el monto). Toda la lógica
 * vive en `lib/ui/monto.ts`.
 *
 * - Cifra en Space Grotesk con dígitos tabulares.
 * - El color del tipo (gasto, ingreso, deuda) solo aparece cuando el monto es > 0.
 * - Accesible: etiqueta + valor leído como «1.250.000 pesos».
 * - `variante="display"`: cifra grande sin caja (captura de movimiento);
 *   `"campo"`: caja como `Field` (saldo inicial, deuda, abono).
 */
export function EntradaMonto({
  value,
  onChange,
  label = 'Monto',
  tipo = 'neutral',
  variante = 'campo',
  error,
  hint,
  autoFocus,
  editable = true,
}: {
  /** Dígitos del monto (`''` si está vacío). */
  value: string
  onChange: (digitos: string) => void
  label?: string
  tipo?: TipoMonto
  variante?: 'campo' | 'display'
  error?: string | null
  hint?: string
  autoFocus?: boolean
  editable?: boolean
}) {
  const theme = useTheme()
  const [focused, setFocused] = useState(false)
  const positivo = value !== '' && Number(value) > 0
  const color = positivo && tipo !== 'neutral' ? theme.colors.financial[tipo === 'egreso' ? 'expense' : tipo === 'ingreso' ? 'income' : 'debt'] : theme.colors.text
  const grande = variante === 'display'
  const escala = grande ? theme.typography.scale.display : theme.typography.scale.h2
  const borderColor = error ? theme.colors.financial.expense : focused ? theme.colors.focus : theme.colors.border

  const input = (
    <TextInput
      accessibilityLabel={label}
      accessibilityHint={error ?? hint ?? 'Escribe solo números'}
      accessibilityValue={{ text: lecturaMonto(value) }}
      accessibilityState={{ disabled: !editable }}
      value={formatearDigitos(value)}
      onChangeText={(texto) => onChange(aplicarCambio(value, texto))}
      placeholder="$ 0"
      placeholderTextColor={theme.colors.placeholder}
      keyboardType="number-pad"
      inputMode="numeric"
      autoFocus={autoFocus}
      editable={editable}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        escala,
        { fontFamily: grande ? theme.typography.fonts.displayBold : theme.typography.fonts.displaySemibold },
        { fontVariant: ['tabular-nums'] },
        grande
          ? { color, paddingVertical: theme.space.xs, minHeight: theme.component.monto.minHeight, alignSelf: 'stretch' }
          : {
              color,
              minHeight: theme.component.monto.minHeight,
              borderRadius: theme.radius.sm,
              borderColor,
              borderWidth: focused || error ? theme.component.field.borderWidthActive : theme.component.field.borderWidth,
              paddingHorizontal: theme.component.field.paddingX,
              backgroundColor: theme.colors.surface,
              opacity: editable ? 1 : theme.component.button.opacidadDeshabilitado,
            },
        // El anillo de foco lo dibuja el borde; en web se quita el outline nativo.
        Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
      ]}
    />
  )

  return (
    <View style={grande ? undefined : { marginBottom: theme.component.field.marginBottom }}>
      <Text variant="label" tone="muted" style={{ marginBottom: grande ? 0 : theme.space.sm }}>
        {label}
      </Text>
      {input}
      {error ? (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" variant="caption" tone="expense" style={{ marginTop: theme.space.xs }}>
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" tone="muted" style={{ marginTop: theme.space.xs }}>
          {hint}
        </Text>
      ) : null}
    </View>
  )
}
