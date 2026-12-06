import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

import { haptics } from '@/lib/haptics'
import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { useTheme } from '@/theme'
import { Text } from './Text'

export interface OpcionSegmento<T extends string> {
  value: T
  label: string
}

/**
 * Control segmentado (2-3 opciones). Reutilizable: tipo de cuenta, de movimiento, etc.
 * El segmento activo es una «pastilla» que se desliza (spring firme) de una
 * opción a otra; con reducción de movimiento cambia directo.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: OpcionSegmento<T>[]
  value: T
  onChange: (value: T) => void
}) {
  const theme = useTheme()
  const { reducir, spring } = useMotionPreference()
  const [ancho, setAncho] = useState(0)
  const { padding, gap, minHeight } = theme.component.segmented
  const indice = Math.max(0, options.findIndex((o) => o.value === value))
  const anchoSegmento = ancho > 0 ? (ancho - padding * 2 - gap * (options.length - 1)) / options.length : 0
  const destino = padding + indice * (anchoSegmento + gap)
  const x = useSharedValue(destino)
  const medido = useRef(false)

  useEffect(() => {
    // La primera medida coloca la pastilla sin animar; después se desliza.
    if (reducir || !medido.current) x.set(destino)
    else x.set(withSpring(destino, spring('firme')))
    if (anchoSegmento > 0) medido.current = true
    // spring cambia solo con `reducir`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destino, reducir])

  const estiloPastilla = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }))

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setAncho(e.nativeEvent.layout.width)}
      style={[
        styles.row,
        {
          backgroundColor: theme.colors.surface2,
          borderRadius: theme.radius.md,
          gap,
          padding,
        },
      ]}
    >
      {anchoSegmento > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pastilla,
            { top: padding, width: anchoSegmento, height: minHeight, borderRadius: theme.radius.sm, backgroundColor: theme.colors.surface },
            estiloPastilla,
          ]}
        />
      ) : null}
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) haptics.seleccion()
              onChange(opt.value)
            }}
            style={[
              styles.seg,
              {
                borderRadius: theme.radius.sm,
                minHeight,
                // Sin pastilla animada aún (primer layout), el activo se pinta directo.
                backgroundColor: active && anchoSegmento === 0 ? theme.colors.surface : 'transparent',
              },
            ]}
          >
            <Text
              variant="label"
              tone={active ? 'default' : 'muted'}
              style={active && { fontFamily: theme.typography.fonts.semibold }}
            >
              {opt.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  seg: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pastilla: { position: 'absolute', left: 0 },
})
