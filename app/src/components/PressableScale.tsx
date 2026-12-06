import { useRef } from 'react'
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { registrarOrigen } from '@/lib/motion/origen'
import { escala } from '@/theme/motion'

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

/**
 * Pressable que se hunde levemente al presionar (0.97, spring «firme»). Corre en
 * el hilo de UI y es interrumpible: soltar a medio camino vuelve desde donde
 * esté. Con reducción de movimiento no escala (solo cambia el estado visual de
 * quien lo use). Con `origen`, al presionar guarda su rect para que el detalle
 * entre desde ahí (ver `EntradaDesdeOrigen`).
 */
export function PressableScale({
  style,
  scaleTo = escala.presionar,
  origen = false,
  onPressIn,
  onPressOut,
  ...props
}: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; scaleTo?: number; origen?: boolean }) {
  const { reducir, spring } = useMotionPreference()
  const ref = useRef<{ measureInWindow: (cb: (x: number, y: number, width: number, height: number) => void) => void }>(null)
  const scale = useSharedValue(1)
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }))

  return (
    <AnimatedPressable
      {...props}
      ref={ref as never}
      onPressIn={(e) => {
        if (!reducir) scale.set(withSpring(scaleTo, spring('firme')))
        if (origen) ref.current?.measureInWindow((x, y, width, height) => registrarOrigen({ x, y, width, height }))
        onPressIn?.(e)
      }}
      onPressOut={(e) => {
        if (!reducir) scale.set(withSpring(1, spring('firme')))
        onPressOut?.(e)
      }}
      style={[style, animated]}
    />
  )
}
