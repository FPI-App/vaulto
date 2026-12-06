import { useEffect } from 'react'
import { Pressable, StyleSheet } from 'react-native'
import Animated, { interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'

import { haptics } from '@/lib/haptics'
import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { useTheme } from '@/theme'

// Medidas tipo Material 3: pista 52×32, borde 2, pulgar 16 (apagado) → 24 (encendido).
const ANCHO = 52
const ALTO = 32
const BORDE = 2
const PULGAR_OFF = 16
const PULGAR_ON = 24

export interface InterruptorProps {
  value: boolean
  onValueChange?: (valor: boolean) => void
  disabled?: boolean
  accessibilityLabel?: string
  accessibilityHint?: string
  testID?: string
}

/**
 * Interruptor propio (no el Switch nativo, cuyo pulgar toma colores del sistema y
 * en oscuro quedaba casi invisible). Apagado: pista tonal con borde `textMuted`
 * (≥ 4,5:1 sobre la superficie) y pulgar claro pequeño. Encendido: pista primaria
 * y pulgar blanco grande. Pulgar con sombra sutil en ambos temas. Spring `firme`;
 * con reducción de movimiento solo hay fundido de color y el pulgar salta.
 */
export function Interruptor({ value, onValueChange, disabled = false, accessibilityLabel, accessibilityHint, testID }: InterruptorProps) {
  const theme = useTheme()
  const { reducir, spring, timing } = useMotionPreference()
  const progreso = useSharedValue(value ? 1 : 0)

  useEffect(() => {
    const destino = value ? 1 : 0
    progreso.set(reducir ? withTiming(destino, timing('rapida')) : withSpring(destino, spring('firme')))
    // spring/timing cambian solo con `reducir`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reducir])

  const colores = theme.colors
  const estiloPista = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progreso.get(), [0, 1], [colores.surface2, colores.primary]),
    borderColor: interpolateColor(progreso.get(), [0, 1], [colores.textMuted, colores.primary]),
  }))
  const estiloPulgar = useAnimatedStyle(() => {
    const p = progreso.get()
    const tamano = interpolate(p, [0, 1], [PULGAR_OFF, PULGAR_ON], 'clamp')
    const centro = interpolate(p, [0, 1], [ALTO / 2, ANCHO - ALTO / 2], 'clamp')
    return {
      width: tamano,
      height: tamano,
      borderRadius: tamano / 2,
      // `left`/`top` se miden desde dentro del borde.
      left: centro - BORDE - tamano / 2,
      top: (ALTO - 2 * BORDE - tamano) / 2,
    }
  })

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      testID={testID}
      disabled={disabled}
      hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      onPress={() => {
        const nuevo = !value
        haptics.interruptor(nuevo)
        onValueChange?.(nuevo)
      }}
      style={disabled ? { opacity: theme.component.button.opacidadDeshabilitado } : undefined}
    >
      <Animated.View style={[styles.pista, estiloPista]}>
        <Animated.View style={[styles.pulgar, { backgroundColor: colores.onPrimary }, theme.shadow.floating, estiloPulgar]} />
      </Animated.View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  pista: { width: ANCHO, height: ALTO, borderRadius: ALTO / 2, borderWidth: BORDE },
  pulgar: { position: 'absolute', shadowOpacity: 0.25, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
})
