import type { LucideIcon } from 'lucide-react-native'
import { useMemo, type ReactNode } from 'react'
import type { AccessibilityActionEvent } from 'react-native'
import { StyleSheet, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

import { haptics } from '@/lib/haptics'
import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { arrastreConResistencia, cruzoUmbral, ladoAlSoltar } from '@/lib/ui/umbralDeslizable'
import { useTheme } from '@/theme'
import { AccionesDeslizablesContext, type AccionesDeslizables } from './accionesDeslizables'
import { Text } from './Text'

export interface AccionDeslizable {
  /** Texto de la acción («Eliminar»). También es la etiqueta de la acción de accesibilidad. */
  etiqueta: string
  icono: LucideIcon
  /** `peligro` (error) o `marca`. */
  tono?: 'peligro' | 'marca'
  alEjecutar: () => void
}

/**
 * Fila con acciones al deslizar. Deslizar a la izquierda revela
 * `alDeslizarIzquierda` (p. ej. Eliminar) y a la derecha `alDeslizarDerecha`
 * (p. ej. Editar). Cruzar el 60 % del ancho de la acción da un tic háptico y
 * «arma» la acción; al soltar se ejecuta y la fila vuelve con spring. Un
 * lanzamiento rápido también ejecuta. Con reducción de movimiento la fila
 * vuelve sin animar.
 *
 * El gesto no es accesible por sí solo: las mismas acciones se exponen como
 * `accessibilityActions` en el botón de la fila (el `ListRow` interno las
 * recoge por contexto; si el hijo no es un `ListRow`, hay que dárselas aparte).
 */
export function FilaDeslizable({
  children,
  alDeslizarIzquierda,
  alDeslizarDerecha,
}: {
  children: ReactNode
  alDeslizarIzquierda?: AccionDeslizable
  alDeslizarDerecha?: AccionDeslizable
}) {
  const theme = useTheme()
  const { reducir, spring } = useMotionPreference()
  const anchoIzq = alDeslizarIzquierda ? theme.component.deslizable.accion : 0
  const anchoDer = alDeslizarDerecha ? theme.component.deslizable.accion : 0

  const x = useSharedValue(0)
  const armada = useSharedValue(false)

  const ejecutar = (lado: 'izquierda' | 'derecha') => {
    ;(lado === 'izquierda' ? alDeslizarIzquierda : alDeslizarDerecha)?.alEjecutar()
  }

  // Las configs se calculan aquí, en JS: `spring()` y `timing()` son funciones JS y
  // llamarlas dentro de un worklet hace caer la app (Worklets: «Tried to
  // synchronously call a Remote Function»). El worklet solo captura los objetos.
  const springFirme = spring('firme')

  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-10, 10],
    onUpdate: (e) => {
      'worklet'
      x.set(arrastreConResistencia(e.translationX, anchoIzq, anchoDer))
      const ahora = cruzoUmbral(x.get(), anchoIzq, anchoDer) !== null
      if (ahora !== armada.get()) {
        armada.set(ahora)
        if (ahora) runOnJS(haptics.umbral)()
      }
    },
    onDeactivate: (e) => {
      'worklet'
      const lado = ladoAlSoltar(x.get(), e.velocityX, anchoIzq, anchoDer)
      armada.set(false)
      if (lado) runOnJS(ejecutar)(lado)
      if (reducir) x.set(0)
      else x.set(withSpring(0, springFirme))
    },
  })

  const estiloFila = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }))
  const estiloIzq = useAnimatedStyle(() => ({ opacity: x.get() < 0 ? 1 : 0, width: Math.max(0, -x.get()) }))
  const estiloDer = useAnimatedStyle(() => ({ opacity: x.get() > 0 ? 1 : 0, width: Math.max(0, x.get()) }))
  const estiloIconoIzq = useAnimatedStyle(() => ({ transform: [{ scale: cruzoUmbral(x.get(), anchoIzq, anchoDer) === 'izquierda' ? 1.15 : 1 }] }))
  const estiloIconoDer = useAnimatedStyle(() => ({ transform: [{ scale: cruzoUmbral(x.get(), anchoIzq, anchoDer) === 'derecha' ? 1.15 : 1 }] }))

  const acciones = useMemo<AccionesDeslizables | null>(() => {
    const lista = [
      alDeslizarIzquierda && { name: 'izquierda', label: alDeslizarIzquierda.etiqueta },
      alDeslizarDerecha && { name: 'derecha', label: alDeslizarDerecha.etiqueta },
    ].filter((a): a is { name: string; label: string } => Boolean(a))
    if (lista.length === 0) return null
    return {
      accessibilityActions: lista,
      onAccessibilityAction: (e: AccessibilityActionEvent) => {
        const nombre = e.nativeEvent.actionName
        if (nombre === 'izquierda' || nombre === 'derecha') ejecutar(nombre)
      },
    }
    // `ejecutar` solo lee las dos acciones de las props.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alDeslizarIzquierda, alDeslizarDerecha])

  if (!alDeslizarIzquierda && !alDeslizarDerecha) return <>{children}</>

  return (
    <View style={styles.contenedor}>
      {alDeslizarDerecha ? (
        <Panel accion={alDeslizarDerecha} lado="izquierda" estilo={estiloDer} estiloIcono={estiloIconoDer} />
      ) : null}
      {alDeslizarIzquierda ? (
        <Panel accion={alDeslizarIzquierda} lado="derecha" estilo={estiloIzq} estiloIcono={estiloIconoIzq} />
      ) : null}
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ backgroundColor: theme.colors.surface }, estiloFila]}>
          <AccionesDeslizablesContext.Provider value={acciones}>{children}</AccionesDeslizablesContext.Provider>
        </Animated.View>
      </GestureDetector>
    </View>
  )
}

/** Panel de color que se revela detrás de la fila. `lado` es el borde donde se ancla. */
function Panel({
  accion,
  lado,
  estilo,
  estiloIcono,
}: {
  accion: AccionDeslizable
  lado: 'izquierda' | 'derecha'
  estilo: object
  estiloIcono: object
}) {
  const theme = useTheme()
  const peligro = (accion.tono ?? 'peligro') === 'peligro'
  const fondo = peligro ? theme.colors.dangerSoft : theme.colors.brandSoft
  const color = peligro ? theme.colors.dangerText : theme.colors.brandSoftText
  const Icono = accion.icono
  return (
    <Animated.View
      // Decorativo: la acción llega por accessibilityActions, no por el panel.
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      pointerEvents="none"
      style={[
        styles.panel,
        lado === 'izquierda' ? { left: 0 } : { right: 0 },
        { backgroundColor: fondo, alignItems: lado === 'izquierda' ? 'flex-start' : 'flex-end', paddingHorizontal: theme.space.lg },
        estilo,
      ]}
    >
      <Animated.View style={[styles.contenidoPanel, { gap: theme.space.xs }, estiloIcono]}>
        <Icono size={theme.component.deslizable.icon} color={color} strokeWidth={2} />
        <Text variant="caption" numberOfLines={1} style={{ color, fontFamily: theme.typography.fonts.semibold }}>
          {accion.etiqueta}
        </Text>
      </Animated.View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  contenedor: { overflow: 'hidden' },
  panel: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', overflow: 'hidden' },
  contenidoPanel: { alignItems: 'center', justifyContent: 'center' },
})
