import { useEffect } from 'react'
import Animated, { Easing, ReduceMotion, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Path } from 'react-native-svg'

import { haptics } from '@/lib/haptics'
import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { useTheme } from '@/theme'

const AnimatedPath = Animated.createAnimatedComponent(Path)
const AnimatedCircle = Animated.createAnimatedComponent(Circle)

/** Largo del trazo de la marca (medido sobre el path de abajo, con holgura). */
const LARGO_TRAZO = 30

/** Duración del trazo. ≤ 400 ms. */
export const DURACION_CHECK = 320

/**
 * Check de éxito: el círculo aparece y la marca se dibuja con un trazo de
 * 320 ms (hilo de UI). Con `haptico`, confirma con `haptics.confirmar()` (que
 * ya respeta la preferencia «Vibración»). Con reducción de movimiento, el
 * trazo aparece completo con un fundido.
 */
export function CheckExito({ size = 72, haptico = false }: { size?: number; haptico?: boolean }) {
  const theme = useTheme()
  const { reducir } = useMotionPreference()
  const trazo = useSharedValue(reducir ? 1 : 0)
  const opacidad = useSharedValue(0)

  useEffect(() => {
    const config = { duration: reducir ? 160 : DURACION_CHECK, easing: Easing.bezier(0.22, 1, 0.36, 1), reduceMotion: ReduceMotion.Never }
    opacidad.set(withTiming(1, { ...config, duration: 120 }))
    trazo.set(withTiming(1, config))
    if (haptico) haptics.confirmar()
  }, [reducir, haptico, trazo, opacidad])

  const propsTrazo = useAnimatedProps(() => ({ strokeDashoffset: LARGO_TRAZO * (1 - trazo.get()) }))
  const propsCirculo = useAnimatedProps(() => ({ opacity: opacidad.get() }))

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <AnimatedCircle cx={24} cy={24} r={22} fill={theme.colors.financial.success} animatedProps={propsCirculo} />
      <AnimatedPath
        d="M14 25 L21 32 L34 17"
        fill="none"
        stroke={theme.colors.bg}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={LARGO_TRAZO}
        animatedProps={propsTrazo}
      />
    </Svg>
  )
}
