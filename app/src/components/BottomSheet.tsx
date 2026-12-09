import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler'
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { haptics } from '@/lib/haptics'
import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { hojaCruzoUmbral, hojaDebeCerrar } from '@/lib/ui/umbralDeslizable'
import { useTheme } from '@/theme'
import { duracionSalida, timings } from '@/theme/motion'
import { Text } from './Text'

/**
 * Hoja modal inferior. La altura la define el contenido (hasta el 90 % de la
 * pantalla).
 *
 * - Abre con spring expresivo y cierra con spring firme sin rebote; el velo se
 *   funde. Con reducción de movimiento solo hay fundidos.
 * - Se cierra arrastrando el asa o la hoja hacia abajo (umbral: 30 % de su alto o
 *   un lanzamiento rápido; `haptics.umbral` al cruzarlo), tocando el velo, con
 *   el botón atrás de Android (`onRequestClose` del Modal es el BackHandler) o
 *   con el botón «Cerrar» del asa (alternativa accesible al gesto).
 * - Accesibilidad: `accessibilityViewIsModal`, título como etiqueta de la hoja y
 *   objetivos de 48 dp. Respeta el área segura inferior.
 *
 * El contenido va dentro de una vista sin scroll; si es largo, use un
 * `ScrollView` propio.
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean
  /** Se llama cuando la hoja terminó de cerrarse por cualquier vía. El padre debe poner `visible` en falso. */
  onClose: () => void
  /** Título visible y etiqueta accesible de la hoja. */
  title?: string
  children: ReactNode
}) {
  // La hoja sigue montada mientras anima su salida.
  const [montada, setMontada] = useState(visible)
  // Se monta al pedir `visible` (ajuste de estado durante el render, sin efecto).
  if (visible && !montada) setMontada(true)
  if (!montada && !visible) return null
  return <Hoja visible={visible} onClose={onClose} onDesmontar={() => setMontada(false)} title={title}>{children}</Hoja>
}

function Hoja({
  visible,
  onClose,
  onDesmontar,
  title,
  children,
}: {
  visible: boolean
  onClose: () => void
  onDesmontar: () => void
  title?: string
  children: ReactNode
}) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const { height: altoPantalla } = useWindowDimensions()
  const { reducir, spring, timing } = useMotionPreference()
  const { sheet } = theme.component

  const alto = useSharedValue(0)
  const trasladoY = useSharedValue(0)
  const velo = useSharedValue(0)
  const fundido = useSharedValue(0)
  const cruzado = useSharedValue(false)
  const cerrando = useRef(false)
  const [medida, setMedida] = useState(false)

  const terminar = useCallback(() => {
    onDesmontar()
    onClose()
  }, [onClose, onDesmontar])

  const cerrar = useCallback(() => {
    if (cerrando.current) return
    cerrando.current = true
    const salida = { ...timing('base'), duration: duracionSalida(timings.base) }
    velo.set(withTiming(0, salida))
    if (reducir) {
      fundido.set(withTiming(0, salida, (fin) => {
        'worklet'
        if (fin) runOnJS(terminar)()
      }))
    } else {
      // Firme y sin rebote: la hoja no debe asomar de vuelta al cerrarse.
      trasladoY.set(withSpring(alto.get(), { ...spring('firme'), overshootClamping: true }, (fin) => {
        'worklet'
        if (fin) runOnJS(terminar)()
      }))
    }
    // timing/spring cambian solo con `reducir`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducir, terminar])

  // Abre cuando ya se midió el contenido (así parte desde justo debajo de la pantalla).
  useEffect(() => {
    if (!medida) return
    velo.set(withTiming(1, timing('base')))
    if (reducir) {
      fundido.set(withTiming(1, timing('base')))
    } else {
      trasladoY.set(alto.get())
      fundido.set(1)
      trasladoY.set(withSpring(0, spring('expresivo')))
    }
    // Solo al terminar de medir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [medida])

  // El padre pidió cerrar (visible = false) sin gesto.
  useEffect(() => {
    if (!visible && medida) cerrar()
  }, [visible, medida, cerrar])

  // Las configs se calculan aquí, en JS: `spring()` y `timing()` son funciones JS y
  // llamarlas dentro de un worklet hace caer la app (Worklets: «Tried to
  // synchronously call a Remote Function»). El worklet solo captura los objetos.
  const springFirme = spring('firme')
  const timingRapida = timing('rapida')

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    failOffsetX: [-24, 24],
    onUpdate: (e) => {
      'worklet'
      const dy = Math.max(0, e.translationY)
      trasladoY.set(dy)
      const ahora = hojaCruzoUmbral(dy, alto.get(), sheet.umbralCierre)
      if (ahora !== cruzado.get()) {
        cruzado.set(ahora)
        runOnJS(haptics.umbral)()
      }
      velo.set(1 - Math.min(1, dy / Math.max(alto.get(), 1)) * 0.6)
    },
    onDeactivate: (e) => {
      'worklet'
      cruzado.set(false)
      if (hojaDebeCerrar(Math.max(0, e.translationY), e.velocityY, alto.get(), sheet.umbralCierre)) {
        runOnJS(cerrar)()
      } else {
        trasladoY.set(withSpring(0, springFirme))
        velo.set(withTiming(1, timingRapida))
      }
    },
  })

  const estiloVelo = useAnimatedStyle(() => ({ opacity: velo.get() }))
  const estiloHoja = useAnimatedStyle(() => ({
    opacity: fundido.get(),
    transform: [{ translateY: trasladoY.get() }],
  }))

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={cerrar}>
      {/* En Android el contenido de un Modal necesita su propia raíz de gestos. */}
      <GestureHandlerRootView style={styles.raiz}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.overlay }, estiloVelo]} />
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" style={StyleSheet.absoluteFill} onPress={cerrar} />
        <GestureDetector gesture={pan}>
          <Animated.View
            accessibilityViewIsModal
            aria-modal
            accessibilityLabel={title}
            onLayout={(e) => {
              alto.set(e.nativeEvent.layout.height)
              if (!medida) setMedida(true)
            }}
            style={[
              styles.hoja,
              {
                maxHeight: altoPantalla * sheet.maxHeightRatio,
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderTopLeftRadius: theme.radius.lg,
                borderTopRightRadius: theme.radius.lg,
                paddingHorizontal: theme.layout.screenPadding + theme.space.xs,
                paddingBottom: Math.max(insets.bottom, theme.space.lg),
              },
              theme.shadow.sheet,
              estiloHoja,
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              accessibilityHint="También puedes arrastrar la hoja hacia abajo"
              onPress={cerrar}
              style={[styles.asa, { minHeight: theme.layout.minTouchTarget }]}
            >
              <View
                style={{
                  width: sheet.handleWidth,
                  height: sheet.handleHeight,
                  borderRadius: theme.radius.full,
                  backgroundColor: theme.colors.border,
                }}
              />
            </Pressable>
            {title ? (
              <Text variant="h3" heading={2} style={{ marginBottom: theme.space.md }}>
                {title}
              </Text>
            ) : null}
            {children}
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  raiz: { flex: 1, justifyContent: 'flex-end' },
  hoja: { borderWidth: 1, borderBottomWidth: 0 },
  asa: { alignItems: 'center', justifyContent: 'center' },
})
