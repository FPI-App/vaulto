import { useCallback, useEffect, useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { Easing, ReduceMotion, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { accent } from '@/theme'

/** Duración total de la celebración. ≤ 600 ms. */
export const DURACION_CELEBRACION = 560

/** Anillos de destello: el segundo sale un poco después y más tenue. */
const ANILLOS = [
  { retraso: 0, opacidad: 0.55 },
  { retraso: 90, opacidad: 0.3 },
] as const

/**
 * Celebración breve (deuda saldada): un destello ámbar que se expande desde el
 * centro y se desvanece, 560 ms en total. Contenida y de una sola vez; no
 * pinta nada con reducción de movimiento (la confirmación visual la da el
 * estado «Saldada» de la pantalla). Se monta, anima y queda invisible: el
 * contenedor debe posicionarla (`StyleSheet.absoluteFill` + `pointerEvents="none"`).
 */
export function Celebracion({ size = 160, onTerminar }: { size?: number; onTerminar?: () => void }) {
  const { reducir } = useMotionPreference()
  // El aviso va por ref: un callback nuevo en cada render no debe reiniciar el destello.
  const aviso = useRef(onTerminar)
  useEffect(() => {
    aviso.current = onTerminar
  }, [onTerminar])
  const terminar = useCallback(() => aviso.current?.(), [])

  useEffect(() => {
    if (reducir) terminar()
  }, [reducir, terminar])

  if (reducir) return null
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.centro}>
      {ANILLOS.map((anillo, i) => (
        <Anillo key={i} size={size} retraso={anillo.retraso} opacidad={anillo.opacidad} onTerminar={i === ANILLOS.length - 1 ? terminar : undefined} />
      ))}
    </View>
  )
}

function Anillo({
  size,
  retraso,
  opacidad,
  onTerminar,
}: {
  size: number
  retraso: number
  opacidad: number
  onTerminar?: () => void
}) {
  const progreso = useSharedValue(0)
  const duracion = DURACION_CELEBRACION - ANILLOS[ANILLOS.length - 1]!.retraso

  useEffect(() => {
    const id = setTimeout(() => {
      progreso.set(
        withTiming(1, { duration: duracion, easing: Easing.bezier(0.22, 1, 0.36, 1), reduceMotion: ReduceMotion.Never }, (terminado) => {
          'worklet'
          if (terminado && onTerminar) runOnJS(onTerminar)()
        }),
      )
    }, retraso)
    return () => clearTimeout(id)
  }, [progreso, retraso, duracion, onTerminar])

  const estilo = useAnimatedStyle(() => {
    const p = progreso.get()
    return { opacity: opacidad * (1 - p), transform: [{ scale: 0.9 + p * 0.7 }] }
  })

  return (
    <Animated.View
      style={[
        styles.anillo,
        { width: size, height: size, borderRadius: size / 2, borderColor: accent[500], backgroundColor: `${accent[500]}33` },
        estilo,
      ]}
    />
  )
}

const styles = StyleSheet.create({
  centro: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  anillo: { position: 'absolute', borderWidth: 3 },
})
