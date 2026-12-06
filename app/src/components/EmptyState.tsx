import type { LucideIcon } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { useTheme } from '@/theme'
import { IconBadge } from './IconBadge'
import { Entrada } from './motion/Entrada'
import { Text } from './Text'

/**
 * Estado vacío reutilizable: ícono + título + pista + acción opcional. Entra
 * con fundido y un desplazamiento corto, escalonado por bloque (ícono, texto,
 * acción); con reducción de movimiento, solo fundido.
 */
export function EmptyState({
  title,
  hint,
  action,
  icon,
}: {
  title: string
  hint?: string
  action?: ReactNode
  icon?: LucideIcon
}) {
  const theme = useTheme()
  return (
    <View style={styles.center}>
      {icon ? (
        <Entrada indice={0} style={{ marginBottom: theme.space.lg }}>
          <IconBadge icon={icon} size={64} />
        </Entrada>
      ) : null}
      <Entrada indice={1} style={styles.textos}>
        <Text variant="h3" heading={2} style={{ textAlign: 'center' }}>
          {title}
        </Text>
        {hint ? (
          <Text tone="muted" style={{ textAlign: 'center', marginTop: theme.space.sm, maxWidth: 300 }}>
            {hint}
          </Text>
        ) : null}
      </Entrada>
      {action ? (
        <Entrada indice={2} style={{ marginTop: theme.space['2xl'], alignSelf: 'stretch' }}>
          {action}
        </Entrada>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 48 },
  textos: { alignItems: 'center' },
})
