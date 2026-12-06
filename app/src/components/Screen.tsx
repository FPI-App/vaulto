import type { ReactNode } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView, type Edge } from 'react-native-safe-area-context'

import { useTheme } from '@/theme'
import { Text } from './Text'

/**
 * Contenedor base de pantalla: fondo del tema, padding lateral de marca (16) y,
 * opcionalmente, cabecera con título grande y scroll.
 */
export function Screen({
  children,
  edges = ['top', 'bottom'],
  padded = true,
  title,
  subtitle,
  headerRight,
  scroll = false,
  tabBar = false,
}: {
  children: ReactNode
  edges?: Edge[]
  padded?: boolean
  title?: string
  subtitle?: string
  headerRight?: ReactNode
  scroll?: boolean
  /** La pantalla vive bajo la tab bar: reserva su alto al final. */
  tabBar?: boolean
}) {
  const theme = useTheme()
  const tabBarClearance = theme.component.screen.tabBarClearance
  const header = title ? (
    <View style={[styles.header, { paddingTop: theme.space.lg, paddingBottom: theme.space.xl }]}>
      <View style={{ flex: 1 }}>
        <Text variant="h1" heading={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text tone="muted" style={{ marginTop: theme.space.xs }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {headerRight}
    </View>
  ) : null
  const padding = padded && { paddingHorizontal: theme.layout.screenPadding + theme.space.xs }

  return (
    <SafeAreaView
      edges={tabBar ? edges.filter((e) => e !== 'bottom') : edges}
      style={[styles.root, { backgroundColor: theme.colors.bg }]}
    >
      {scroll ? (
        <ScrollView
          style={styles.content}
          contentContainerStyle={[padding, { paddingBottom: tabBar ? tabBarClearance : theme.space['3xl'] }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, padding, tabBar && { paddingBottom: tabBarClearance - theme.space['2xl'] }]}>
          {header}
          {children}
        </View>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
})
