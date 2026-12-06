import { BlurView } from 'expo-blur'
import { router, usePathname, type Tabs } from 'expo-router'
import type { LucideIcon } from 'lucide-react-native'
import ArrowLeftRight from 'lucide-react-native/icons/arrow-left-right'
import Handshake from 'lucide-react-native/icons/handshake'
import House from 'lucide-react-native/icons/house'
import UserRound from 'lucide-react-native/icons/user-round'
import { useEffect, useRef, useState, type ComponentProps } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { haptics } from '@/lib/haptics'
import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { useTheme } from '@/theme'
import { FAB } from './FAB'
import { Text } from './Text'

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0]

/** Rutas raíz donde se ve la tab bar (el aviso se coloca por encima de ella). */
export const RUTAS_CON_TABBAR = new Set(['/', '/movimientos', '/deudas', '/perfil', '/cuentas', '/categorias'])

/**
 * `label` es lo que se ve; `accessibilityLabel` lo que lee el lector de pantalla.
 * Decisión (#64): en una barra de cinco huecos «Movimientos» (11 letras, 12 px
 * mínimo) se cortaba como «Movimien…». Se muestra «Historial» (9 letras, una
 * palabra) y el lector sigue diciendo «Movimientos», que es el nombre de la
 * pantalla. El hueco del «+» también se estrecha para repartir el ancho a las
 * pestañas.
 */
const TABS: { name: string; label: string; accessibilityLabel: string; icon: LucideIcon }[] = [
  { name: 'index', label: 'Inicio', accessibilityLabel: 'Inicio', icon: House },
  { name: 'movimientos', label: 'Historial', accessibilityLabel: 'Movimientos', icon: ArrowLeftRight },
  { name: 'deudas', label: 'Deudas', accessibilityLabel: 'Deudas', icon: Handshake },
  { name: 'perfil', label: 'Perfil', accessibilityLabel: 'Perfil', icon: UserRound },
]

interface Medida {
  x: number
  width: number
}

/**
 * Tab bar flotante de vidrio (§6.6): cuatro destinos y el «+» central para
 * registrar un movimiento, la acción más frecuente. Cuentas y Categorías no
 * están en la barra; se llega desde Inicio y Movimientos. La pestaña activa
 * lleva una píldora de marca que se desliza (spring firme) de una a otra; con
 * reducción de movimiento solo cambia con un fundido.
 */
export function TabBar({ state, navigateToTab }: TabBarProps) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const pathname = usePathname()
  const { reducir, spring, timing } = useMotionPreference()
  // Rutas sin _layout propio se llaman «perfil/index»: se compara por segmento.
  const current = state.routes[state.index]?.name.split('/')[0]

  const medidas = useRef<Record<string, Medida>>({})
  const [listo, setListo] = useState(false)
  const x = useSharedValue(0)
  const ancho = useSharedValue(0)
  const visible = useSharedValue(0)
  const activa = TABS.find((t) => t.name === current)?.name ?? null

  useEffect(() => {
    const m = activa ? medidas.current[activa] : undefined
    if (!m) {
      visible.set(withTiming(0, timing('rapida')))
      return
    }
    ancho.set(m.width)
    if (reducir || visible.get() === 0) {
      // Primera vez o con reducción: sin traslado, solo aparece.
      x.set(m.x)
      visible.set(withTiming(1, timing('rapida')))
    } else {
      x.set(withSpring(m.x, spring('firme')))
      visible.set(withTiming(1, timing('rapida')))
    }
    // spring/timing cambian solo con `reducir`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activa, listo, reducir])

  const estiloIndicador = useAnimatedStyle(() => ({
    opacity: visible.get(),
    width: ancho.get(),
    transform: [{ translateX: x.get() }],
  }))

  // Solo en las pantallas raíz; en formularios y detalles (modales) estorba.
  if (!RUTAS_CON_TABBAR.has(pathname)) return null

  const renderTab = ({ name, label, accessibilityLabel, icon: Icon }: (typeof TABS)[number]) => {
    const focused = current === name
    const color = focused ? theme.colors.brandSoftText : theme.colors.textMuted
    return (
      <Pressable
        key={name}
        accessibilityRole="tab"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected: focused }}
        onLayout={(e) => {
          medidas.current[name] = { x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width }
          setListo(true)
        }}
        onPress={() => {
          const route = state.routes.find((r) => r.name.split('/')[0] === name)
          if (route && !focused) {
            haptics.seleccion()
            navigateToTab(route.key)
          }
        }}
        style={styles.tab}
      >
        <Icon size={theme.component.tabBar.icon} color={color} strokeWidth={focused ? 2.3 : 1.8} />
        <Text
          variant="caption"
          numberOfLines={1}
          style={{
            color,
            marginTop: theme.space.xs / 2 + 1,
            fontFamily: focused ? theme.typography.fonts.semibold : theme.typography.fonts.medium,
          }}
        >
          {label}
        </Text>
      </Pressable>
    )
  }

  const glass = {
    backgroundColor: theme.colors.glassFill,
    borderColor: theme.colors.glassBorder,
  }

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, theme.space.md), paddingHorizontal: theme.component.tabBar.inset }]}
    >
      <View
        accessibilityRole="tablist"
        style={[
          styles.bar,
          glass,
          {
            height: theme.component.tabBar.height,
            borderRadius: theme.radius.lg,
            paddingHorizontal: theme.component.tabBar.padding,
          },
          theme.shadow.bar,
        ]}
      >
        {Platform.OS === 'web' ? (
          <View style={[StyleSheet.absoluteFill, { backdropFilter: 'blur(20px) saturate(160%)' } as object]} />
        ) : (
          // En Android de gama baja el blur cae a la superficie semisólida (§6.1).
          <BlurView intensity={30} tint={theme.mode === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        )}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.indicador,
            {
              top: theme.component.tabBar.padding,
              bottom: theme.component.tabBar.padding,
              borderRadius: theme.radius.full,
              backgroundColor: theme.colors.brandSoft,
            },
            estiloIndicador,
          ]}
        />
        {TABS.slice(0, 2).map(renderTab)}
        <View style={[styles.hueco, { width: theme.component.fab.size + theme.space.sm }]}>
          <FAB onPress={() => router.push('/movimientos/nuevo')} />
        </View>
        {TABS.slice(2).map(renderTab)}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%' },
  hueco: { alignItems: 'center', justifyContent: 'center', height: '100%' },
  indicador: { position: 'absolute', left: 0 },
})
