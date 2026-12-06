import type { LucideIcon } from 'lucide-react-native'
import { StyleSheet } from 'react-native'

import { useTheme } from '@/theme'
import { PressableScale } from './PressableScale'

/** Botón circular de solo ícono (volver, cerrar). Tamaño en `component.iconButton` (48): área táctil real también en web, donde hitSlop no aplica. */
export function IconButton({
  icon: Icon,
  label,
  onPress,
}: {
  icon: LucideIcon
  label: string
  onPress: () => void
}) {
  const theme = useTheme()
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      scaleTo={0.92}
      style={[
        styles.base,
        {
          width: theme.component.iconButton.size,
          height: theme.component.iconButton.size,
          borderRadius: theme.radius.full,
          backgroundColor: theme.colors.surface2,
        },
      ]}
    >
      <Icon size={theme.component.iconButton.icon} color={theme.colors.text} strokeWidth={2} />
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
})
