import { Switch, type SwitchProps } from 'react-native'

import { haptics } from '@/lib/haptics'
import { useTheme } from '@/theme'

/** Interruptor con los colores del tema y háptico de encendido/apagado. */
export function Interruptor({ onValueChange, ...props }: SwitchProps) {
  const theme = useTheme()
  return (
    <Switch
      trackColor={{ true: theme.colors.primary, false: theme.colors.border }}
      thumbColor={theme.colors.surface}
      {...props}
      onValueChange={(valor) => {
        haptics.interruptor(valor)
        onValueChange?.(valor)
      }}
    />
  )
}
