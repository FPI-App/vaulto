import { usePathname } from 'expo-router'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { haptics } from '@/lib/haptics'
import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import {
  colaVacia,
  descartar,
  encolar,
  tiempoRestante,
  vaciar,
  type AccionSnackbar,
  type AvisoSnackbar,
  type EntradaSnackbar,
  type EstadoCola,
} from '@/lib/ui/snackbarCola'
import { avisoDebeDescartarse } from '@/lib/ui/umbralDeslizable'
import { useTheme } from '@/theme'
import { desplazamiento, duracionSalida, timings } from '@/theme/motion'
import { Text } from './Text'
import { RUTAS_CON_TABBAR } from './TabBar'

export type { AccionSnackbar, EntradaSnackbar }

/**
 * API pública del Snackbar. Estable: la captura automática de movimientos (F2,
 * #48) la usa tal cual.
 */
export interface ApiSnackbar {
  /**
   * Muestra un aviso breve en la parte baja, sobre la tab bar. Uno a la vez:
   * si ya hay uno visible, el nuevo espera su turno (máximo 3 en espera; los
   * más antiguos se descartan). Se cierra solo a los 5 s (`duracionMs`, entre
   * 2 y 15 s), al deslizarlo hacia un lado o al presionar la acción. Mientras
   * el dedo lo toca, el tiempo se pausa.
   *
   * @example
   * const { mostrar } = useSnackbar()
   * mostrar({ mensaje: 'Movimiento eliminado', accion: { etiqueta: 'Deshacer', alPresionar: () => restaurar() } })
   */
  mostrar: (entrada: EntradaSnackbar) => void
  /** Cierra el aviso visible y vacía la cola (p. ej. al cerrar sesión). */
  ocultarTodo: () => void
}

const SnackbarContext = createContext<ApiSnackbar | null>(null)

/** Hook del Snackbar. Debe usarse dentro de `SnackbarProvider` (montado en el layout raíz). */
export function useSnackbar(): ApiSnackbar {
  const api = useContext(SnackbarContext)
  if (!api) throw new Error('useSnackbar debe usarse dentro de un SnackbarProvider')
  return api
}

/** Proveedor global: monta el anfitrión visual y expone `useSnackbar()`. Va en el layout raíz, dentro del tema. */
export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoCola>(colaVacia)
  const mostrar = useCallback((entrada: EntradaSnackbar) => setEstado((s) => encolar(s, entrada)), [])
  const ocultarTodo = useCallback(() => setEstado((s) => vaciar(s)), [])
  const terminar = useCallback((id: number) => setEstado((s) => descartar(s, id)), [])
  const api = useMemo<ApiSnackbar>(() => ({ mostrar, ocultarTodo }), [mostrar, ocultarTodo])

  return (
    <SnackbarContext.Provider value={api}>
      {children}
      {estado.actual ? <AvisoVisible key={estado.actual.id} aviso={estado.actual} onTerminar={terminar} /> : null}
    </SnackbarContext.Provider>
  )
}

function AvisoVisible({ aviso, onTerminar }: { aviso: AvisoSnackbar; onTerminar: (id: number) => void }) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const pathname = usePathname()
  const { reducir, spring, timing } = useMotionPreference()
  const { snackbar, tabBar } = theme.component

  // Colores inversos a la superficie: oscuro en tema claro y viceversa.
  const fondo = theme.colors.text
  const texto = theme.colors.bg
  const colorAccion = theme.mode === 'dark' ? theme.colors.brand[600] : theme.colors.brand[300]

  const desdeAbajo = desplazamiento.largo + snackbar.minHeight
  const opacidad = useSharedValue(0)
  const trasladoY = useSharedValue(reducir ? 0 : desdeAbajo)
  const trasladoX = useSharedValue(0)
  const ancho = useSharedValue(0)
  const cerrando = useRef(false)

  // Temporizador con pausa: el tiempo restante se descuenta al soltar.
  const restante = useRef(aviso.duracionMs)
  const inicio = useRef(0)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  const terminar = useCallback(() => onTerminar(aviso.id), [onTerminar, aviso.id])

  const cerrar = useCallback(
    (lado: 'abajo' | 'izquierda' | 'derecha' = 'abajo') => {
      if (cerrando.current) return
      cerrando.current = true
      if (temporizador.current) clearTimeout(temporizador.current)
      const duracion = { ...timing('base'), duration: duracionSalida(timings.base) }
      opacidad.set(withTiming(0, duracion, (fin) => {
        'worklet'
        if (fin) runOnJS(terminar)()
      }))
      if (!reducir) {
        if (lado === 'abajo') trasladoY.set(withTiming(desplazamiento.largo, duracion))
        else trasladoX.set(withTiming((lado === 'izquierda' ? -1 : 1) * ancho.get(), duracion))
      }
    },
    // Los shared values y timing son estables mientras no cambie `reducir`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reducir, terminar],
  )

  const armar = useCallback(() => {
    if (temporizador.current) clearTimeout(temporizador.current)
    inicio.current = Date.now()
    temporizador.current = setTimeout(() => cerrar('abajo'), restante.current)
  }, [cerrar])

  const pausar = useCallback(() => {
    if (cerrando.current || !temporizador.current) return
    clearTimeout(temporizador.current)
    temporizador.current = null
    restante.current = tiempoRestante(restante.current, Date.now() - inicio.current)
  }, [])

  const reanudar = useCallback(() => {
    if (!cerrando.current && !temporizador.current) armar()
  }, [armar])

  useEffect(() => {
    opacidad.set(withTiming(1, timing('base')))
    if (!reducir) trasladoY.set(withSpring(0, spring('suave')))
    // El anuncio cubre iOS, donde accessibilityLiveRegion no existe.
    AccessibilityInfo.announceForAccessibility(aviso.accion ? `${aviso.mensaje}. ${aviso.accion.etiqueta} disponible` : aviso.mensaje)
    armar()
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    }
    // Solo al montar: cada aviso es una instancia nueva (key = id).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Las configs se calculan aquí, en JS: `spring()` y `timing()` son funciones JS y
  // llamarlas dentro de un worklet hace caer la app (Worklets: «Tried to
  // synchronously call a Remote Function»). El worklet solo captura los objetos.
  const springFirme = spring('firme')

  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-12, 12],
    onBegin: () => {
      'worklet'
      runOnJS(pausar)()
    },
    onUpdate: (e) => {
      'worklet'
      trasladoX.set(e.translationX)
    },
    onDeactivate: (e) => {
      'worklet'
      if (avisoDebeDescartarse(e.translationX, e.velocityX, ancho.get())) {
        runOnJS(cerrar)(e.translationX < 0 ? 'izquierda' : 'derecha')
      } else {
        trasladoX.set(withSpring(0, springFirme))
        runOnJS(reanudar)()
      }
    },
    onFinalize: () => {
      'worklet'
      // Un toque sin arrastre también pausó: se reanuda al soltar.
      runOnJS(reanudar)()
    },
  })

  const estilo = useAnimatedStyle(() => ({
    opacity: opacidad.get() * (1 - Math.min(1, Math.abs(trasladoX.get()) / Math.max(ancho.get(), 1)) * 0.6),
    transform: [{ translateY: trasladoY.get() }, { translateX: trasladoX.get() }],
  }))

  const conTabBar = RUTAS_CON_TABBAR.has(pathname)
  const abajo = conTabBar
    ? Math.max(insets.bottom, theme.space.md) + tabBar.height + snackbar.aboveTabBar
    : Math.max(insets.bottom, theme.space.md)

  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.capa, { paddingHorizontal: theme.layout.screenPadding, paddingBottom: abajo }]}>
      <GestureDetector gesture={pan}>
        <Animated.View
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          accessible
          onLayout={(e) => ancho.set(e.nativeEvent.layout.width)}
          style={[
            styles.aviso,
            {
              maxWidth: snackbar.maxWidth,
              minHeight: snackbar.minHeight,
              backgroundColor: fondo,
              borderRadius: theme.radius.md,
              paddingLeft: theme.space.lg,
              paddingRight: aviso.accion ? theme.space.xs : theme.space.lg,
              paddingVertical: theme.space.sm,
              gap: theme.space.sm,
            },
            theme.shadow.sheet,
            estilo,
          ]}
        >
          <Text variant="body" style={[styles.mensaje, { color: texto }]}>
            {aviso.mensaje}
          </Text>
          {aviso.accion ? (
            <BotonAccion
              accion={aviso.accion}
              color={colorAccion}
              onPress={() => {
                haptics.deshacer()
                cerrar('abajo')
                aviso.accion?.alPresionar()
              }}
            />
          ) : null}
        </Animated.View>
      </GestureDetector>
    </View>
  )
}

function BotonAccion({ accion, color, onPress }: { accion: AccionSnackbar; color: string; onPress: () => void }) {
  const theme = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accion.etiqueta}
      onPress={onPress}
      style={[styles.accion, { minHeight: theme.layout.minTouchTarget, paddingHorizontal: theme.space.md, borderRadius: theme.radius.sm }]}
    >
      <Text variant="label" style={{ color, fontFamily: theme.typography.fonts.semibold }}>
        {accion.etiqueta}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  capa: { justifyContent: 'flex-end', alignItems: 'center' },
  aviso: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  mensaje: { flex: 1 },
  accion: { alignItems: 'center', justifyContent: 'center', minWidth: 64 },
})
