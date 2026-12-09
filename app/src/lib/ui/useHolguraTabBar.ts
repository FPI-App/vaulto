import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useTheme } from '@/theme'
import { holguraTabBar } from './holguraTabBar'

/** Holgura inferior para contenido bajo la tab bar; crece con la barra de botones del sistema. */
export function useHolguraTabBar(): number {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  return holguraTabBar(theme.component.screen.tabBarClearance, insets.bottom, theme.space.md)
}
