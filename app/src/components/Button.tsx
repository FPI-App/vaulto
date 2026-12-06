import type { LucideIcon } from 'lucide-react-native'
import { useState } from 'react'
import { ActivityIndicator, StyleSheet } from 'react-native'

import { useTheme, type Theme } from '@/theme'
import { PressableScale } from './PressableScale'
import { Text } from './Text'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

/**
 * Botón de marca. Estados: normal, presionado (se hunde a 0.97 y cambia de
 * tono), deshabilitado (atenuado, `accessibilityState.disabled`) y cargando
 * (spinner en lugar del texto, `busy`; no se puede volver a presionar y
 * conserva la medida para que el layout no salte). Alto mínimo 48 dp.
 */
export function Button({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  icon: Icon,
  size = 'lg',
}: {
  label: string
  onPress: () => void
  loading?: boolean
  disabled?: boolean
  variant?: ButtonVariant
  icon?: LucideIcon
  size?: 'md' | 'lg'
}) {
  const theme = useTheme()
  const [presionado, setPresionado] = useState(false)
  const isDisabled = disabled || loading
  const { bg, fg, border } = colors(theme, variant, presionado && !isDisabled)

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      onPressIn={() => setPresionado(true)}
      onPressOut={() => setPresionado(false)}
      style={[
        styles.base,
        {
          minHeight: size === 'lg' ? theme.component.button.heightLg : theme.component.button.heightMd,
          borderRadius: theme.radius.full,
          backgroundColor: bg,
          borderColor: border,
          borderWidth: border === 'transparent' ? 0 : 1,
          opacity: isDisabled && !loading ? theme.component.button.opacidadDeshabilitado : 1,
          gap: theme.component.button.gap,
          paddingHorizontal: theme.component.button.paddingX,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {Icon ? <Icon size={theme.component.button.iconSize} color={fg} strokeWidth={2} /> : null}
          <Text variant="bodyLg" style={{ color: fg, fontFamily: theme.typography.fonts.semibold }}>
            {label}
          </Text>
        </>
      )}
    </PressableScale>
  )
}

function colors(theme: Theme, variant: ButtonVariant, presionado: boolean) {
  switch (variant) {
    case 'primary':
      return {
        bg: presionado ? theme.colors.primaryPressed : theme.colors.primary,
        fg: theme.colors.onPrimary,
        border: 'transparent',
      }
    case 'secondary':
      return {
        bg: presionado ? theme.colors.surface2 : theme.colors.secondary,
        fg: theme.colors.onSecondary,
        border: theme.colors.border,
      }
    case 'danger':
      return {
        bg: presionado ? theme.colors.dangerSoft : 'transparent',
        fg: theme.colors.dangerText,
        border: theme.colors.border,
      }
    default:
      return {
        bg: presionado ? theme.colors.brandSoft : 'transparent',
        fg: presionado ? theme.colors.brandSoftText : theme.colors.actionText,
        border: 'transparent',
      }
  }
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
