import type { LucideIcon } from 'lucide-react-native'
import Plus from 'lucide-react-native/icons/plus'
import { StyleSheet } from 'react-native'

import { haptics } from '@/lib/haptics'
import { useTheme } from '@/theme'
import { PressableScale } from './PressableScale'

/**
 * Botón de acción flotante (círculo de marca con sombra `floating`). Se hunde
 * a 0.97 al presionar y da un tic háptico de selección. 52 dp: sobre el mínimo
 * táctil de 48. Por defecto es «Registrar movimiento» (el «+» de la tab bar).
 */
export function FAB({
  onPress,
  label = 'Registrar movimiento',
  icon: Icono = Plus,
}: {
  onPress: () => void
  /** Texto para el lector de pantalla; el FAB no muestra texto. */
  label?: string
  icon?: LucideIcon
}) {
  const theme = useTheme()
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        haptics.seleccion()
        onPress()
      }}
      scaleTo={theme.component.fab.pressed}
      style={[
        styles.base,
        {
          width: theme.component.fab.size,
          height: theme.component.fab.size,
          borderRadius: theme.radius.full,
          backgroundColor: theme.colors.primary,
        },
        theme.shadow.floating,
      ]}
    >
      <Icono size={theme.component.fab.icon} color={theme.colors.onPrimary} strokeWidth={2.4} />
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
})
