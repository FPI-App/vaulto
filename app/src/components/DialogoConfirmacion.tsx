import { useEffect, useRef, useSyncExternalStore, type ComponentRef, type Ref } from 'react'
import { AccessibilityInfo, findNodeHandle, Modal, Platform, Pressable, StyleSheet, View } from 'react-native'
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'

import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { useTheme } from '@/theme'
import { desplazamiento, duracionSalida, escala, timings } from '@/theme/motion'
import { Text } from './Text'

export interface OpcionesConfirmacion {
  titulo: string
  mensaje?: string
  /** Texto del botón de confirmar: «Eliminar», «Archivar», «Cerrar sesión». */
  etiquetaConfirmar: string
  etiquetaCancelar?: string
  /** Acción destructiva: el botón de confirmar va en color de error. Por defecto `true`. */
  destructivo?: boolean
  alConfirmar: () => void
  alCancelar?: () => void
}

// Una confirmación a la vez; las demás esperan. Misma idea que `showAlert`,
// pero con el diálogo de la app también en nativo (foco inicial en «Cancelar»,
// botón destructivo en color de error).
interface Pendiente extends OpcionesConfirmacion {
  id: number
}
let cola: Pendiente[] = []
let siguiente = 1
const oyentes = new Set<() => void>()
const emitir = () => oyentes.forEach((o) => o())

/**
 * Pide confirmación antes de una acción destructiva o difícil de revertir
 * (cerrar sesión, archivar, eliminar). Requiere `ConfirmacionHost` en el layout raíz.
 * El foco inicial queda en «Cancelar»: confirmar siempre es una decisión deliberada.
 *
 * @example
 * confirmar({ titulo: 'Eliminar movimiento', mensaje: 'Los saldos se recalculan sin él.', etiquetaConfirmar: 'Eliminar', alConfirmar: eliminar })
 */
export function confirmar(opciones: OpcionesConfirmacion): void {
  cola = [...cola, { ...opciones, id: siguiente++ }]
  emitir()
}

function cerrarPendiente(id: number) {
  cola = cola.filter((p) => p.id !== id)
  emitir()
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente)
  return () => oyentes.delete(oyente)
}

/** Montar una vez en el layout raíz. */
export function ConfirmacionHost() {
  const actual = useSyncExternalStore(suscribir, () => cola[0], () => undefined)
  if (!actual) return null
  return <DialogoConfirmacion key={actual.id} opciones={actual} onTerminar={() => cerrarPendiente(actual.id)} />
}

/**
 * Diálogo de confirmación (presentacional). Entra con fundido y spring suave;
 * sale en el 65 % del tiempo. Con reducción de movimiento solo hay fundido.
 */
export function DialogoConfirmacion({ opciones, onTerminar }: { opciones: OpcionesConfirmacion; onTerminar: () => void }) {
  const theme = useTheme()
  const { reducir, spring, timing } = useMotionPreference()
  const opacidad = useSharedValue(0)
  const entrada = useSharedValue(reducir ? 1 : 0)
  const cerrando = useRef(false)
  const refCancelar = useRef<ComponentRef<typeof Pressable>>(null)
  const destructivo = opciones.destructivo ?? true

  useEffect(() => {
    opacidad.set(withTiming(1, timing('base')))
    if (!reducir) entrada.set(withSpring(1, spring('suave')))
    // Foco inicial en «Cancelar» para el lector de pantalla.
    const id = setTimeout(() => {
      const nodo = findNodeHandle(refCancelar.current)
      if (nodo) AccessibilityInfo.setAccessibilityFocus(nodo)
    }, timings.base)
    return () => clearTimeout(id)
    // Solo al montar: cada confirmación es una instancia nueva (key = id).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const estiloVelo = useAnimatedStyle(() => ({ opacity: opacidad.get() }))
  const estiloTarjeta = useAnimatedStyle(() => {
    const p = entrada.get()
    return {
      opacity: opacidad.get(),
      transform: [{ translateY: (1 - p) * desplazamiento.medio }, { scale: escala.minimaEntrada + (1 - escala.minimaEntrada) * p }],
    }
  })

  const cerrar = (confirmado: boolean) => {
    if (cerrando.current) return
    cerrando.current = true
    const terminar = () => {
      onTerminar()
      if (confirmado) opciones.alConfirmar()
      else opciones.alCancelar?.()
    }
    opacidad.set(
      withTiming(0, { ...timing('base'), duration: duracionSalida(timings.base) }, (fin) => {
        'worklet'
        if (fin) runOnJS(terminar)()
      }),
    )
  }

  return (
    <Modal transparent visible animationType="none" onRequestClose={() => cerrar(false)}>
      <View style={styles.fondo}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.overlay }, estiloVelo]} />
        <Pressable accessibilityLabel="Cancelar" accessibilityRole="button" style={StyleSheet.absoluteFill} onPress={() => cerrar(false)} />
        <Animated.View
          accessibilityRole="alert"
          accessibilityViewIsModal
          aria-modal
          style={[
            styles.tarjeta,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.lg },
            theme.shadow.sheet,
            estiloTarjeta,
          ]}
        >
          <Text variant="h3" heading={2}>
            {opciones.titulo}
          </Text>
          {opciones.mensaje ? (
            <Text tone="muted" style={{ marginTop: theme.space.sm }}>
              {opciones.mensaje}
            </Text>
          ) : null}
          <View style={[styles.acciones, { marginTop: theme.space['2xl'], gap: theme.space.sm }]}>
            <View style={styles.accion}>
              <BotonDialogo
                refBoton={refCancelar}
                etiqueta={opciones.etiquetaCancelar ?? 'Cancelar'}
                onPress={() => cerrar(false)}
                autoFocus
                fondo={theme.colors.secondary}
                color={theme.colors.onSecondary}
                borde={theme.colors.border}
              />
            </View>
            <View style={styles.accion}>
              <BotonDialogo
                etiqueta={opciones.etiquetaConfirmar}
                onPress={() => cerrar(true)}
                fondo={destructivo ? theme.colors.dangerSoft : theme.colors.primary}
                color={destructivo ? theme.colors.dangerText : theme.colors.onPrimary}
                borde={destructivo ? theme.colors.dangerText : 'transparent'}
              />
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  )
}

function BotonDialogo({
  etiqueta,
  onPress,
  fondo,
  color,
  borde,
  refBoton,
  autoFocus,
}: {
  etiqueta: string
  onPress: () => void
  fondo: string
  color: string
  borde: string
  refBoton?: Ref<ComponentRef<typeof Pressable>>
  autoFocus?: boolean
}) {
  const theme = useTheme()
  return (
    <Pressable
      ref={refBoton}
      // En web, `autoFocus` deja el foco de teclado en «Cancelar».
      {...(Platform.OS === 'web' && autoFocus ? ({ autoFocus: true } as object) : null)}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      onPress={onPress}
      style={({ pressed }) => [
        styles.boton,
        {
          minHeight: theme.component.button.heightMd,
          borderRadius: theme.radius.full,
          backgroundColor: fondo,
          borderColor: borde,
          borderWidth: borde === 'transparent' ? 0 : 1,
          paddingHorizontal: theme.component.button.paddingX,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text variant="bodyLg" style={{ color, fontFamily: theme.typography.fonts.semibold }}>
        {etiqueta}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  fondo: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  tarjeta: { width: '100%', maxWidth: 380, padding: 24, borderWidth: 1 },
  acciones: { flexDirection: 'row', flexWrap: 'wrap' },
  accion: { flexGrow: 1, flexBasis: 120 },
  boton: { alignItems: 'center', justifyContent: 'center' },
})
