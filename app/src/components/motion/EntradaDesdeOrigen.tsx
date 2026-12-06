import { useEffect, useState, type ReactNode } from 'react'
import { StyleSheet, useWindowDimensions } from 'react-native'
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'

import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { calcularEntradaOrigen, consumirOrigen, type EntradaOrigen } from '@/lib/motion/origen'

/**
 * Entrada de un detalle «desde» la fila que se tocó, sin Shared Element
 * Transitions (siguen tras un flag experimental en Reanimated 4.2–4.7). El
 * contenido nace del punto de la fila con fundido, escala 0.94 → 1 y una
 * traslación de hasta 24 dp, todo en el hilo de UI y con spring suave. Si no
 * hay origen vigente (entrada por enlace, recarga), el contenido se muestra
 * sin animar. Con reducción: solo fundido.
 */
export function EntradaDesdeOrigen({ children }: { children: ReactNode }) {
  const ventana = useWindowDimensions()
  const { reducir, spring, timing } = useMotionPreference()
  const [entrada] = useState<EntradaOrigen | null>(() => {
    const rect = consumirOrigen()
    return rect ? calcularEntradaOrigen(rect, ventana, reducir) : null
  })
  const progreso = useSharedValue(entrada ? 0 : 1)
  const opacidad = useSharedValue(entrada ? 0 : 1)

  useEffect(() => {
    if (!entrada) return
    opacidad.set(withTiming(1, timing('base')))
    progreso.set(reducir ? 1 : withSpring(1, { ...spring('suave'), reduceMotion: ReduceMotion.Never }))
    // Solo al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const estilo = useAnimatedStyle(() => {
    if (!entrada) return {}
    const p = progreso.get()
    return {
      opacity: opacidad.get(),
      transform: [{ translateY: entrada.desdeY * (1 - p) }, { scale: entrada.escalaInicial + (1 - entrada.escalaInicial) * p }],
      transformOrigin: `${entrada.origenX} ${entrada.origenY}`,
    }
  })

  return <Animated.View style={[styles.relleno, estilo]}>{children}</Animated.View>
}

const styles = StyleSheet.create({
  relleno: { flex: 1 },
})
