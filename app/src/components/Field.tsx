import { useState } from 'react'
import { Platform, TextInput, View, type TextInputProps } from 'react-native'

import { useTheme } from '@/theme'
import { Text } from './Text'

export function Field({
  label,
  hint,
  error,
  onFocus,
  onBlur,
  style,
  ...inputProps
}: { label: string; hint?: string; error?: string | null } & TextInputProps) {
  const theme = useTheme()
  const [focused, setFocused] = useState(false)
  const borderColor = error
    ? theme.colors.financial.expense
    : focused
      ? theme.colors.focus
      : theme.colors.border

  return (
    <View style={{ marginBottom: theme.component.field.marginBottom }}>
      <Text variant="label" tone="muted" style={{ marginBottom: theme.space.sm }}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.colors.placeholder}
        onFocus={(e) => {
          setFocused(true)
          onFocus?.(e)
        }}
        onBlur={(e) => {
          setFocused(false)
          onBlur?.(e)
        }}
        style={[
          theme.typography.scale.bodyLg,
          {
            minHeight: theme.component.field.minHeight,
            borderRadius: theme.radius.sm,
            borderColor,
            borderWidth: focused || error ? theme.component.field.borderWidthActive : theme.component.field.borderWidth,
            paddingHorizontal: theme.component.field.paddingX,
            backgroundColor: theme.colors.surface,
            color: theme.colors.text,
          },
          // El anillo de foco lo dibuja el borde; en web se quita el outline nativo.
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
          style,
        ]}
        {...inputProps}
      />
      {error ? (
        <Text accessibilityRole="alert" variant="caption" tone="expense" style={{ marginTop: theme.space.xs }}>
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
