import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Alert, Modal, Platform, Pressable, StyleSheet, View, type AlertButton } from 'react-native'

import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'

import { Button } from '@/components/Button'
import { Text } from '@/components/Text'
import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { useTheme } from '@/theme'
import { desplazamiento, duracionSalida, escala, timings } from '@/theme/motion'

interface PendingAlert {
  id: number
  title: string
  message?: string
  buttons: AlertButton[]
}

// En react-native-web `Alert.alert` es una función vacía: confirmaciones y
// errores desaparecían sin aviso. En web se pintan con <AlertHost /> (§6.1:
// modal con fondo velado); en nativo se delega al diálogo del sistema.
let queue: PendingAlert[] = []
let nextId = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Misma firma que `Alert.alert`, pero funciona también en web. */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]): void {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons)
    return
  }
  queue = [...queue, { id: nextId++, title, message, buttons: buttons?.length ? buttons : [{ text: 'Entendido' }] }]
  emit()
}

function dismiss(id: number) {
  queue = queue.filter((a) => a.id !== id)
  emit()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Montar una vez en el layout raíz. En nativo no pinta nada. */
export function AlertHost() {
  const current = useSyncExternalStore(subscribe, () => queue[0], () => undefined)
  if (!current) return null
  return <Dialogo key={current.id} current={current} />
}

/**
 * Entra con fundido del velo y de la tarjeta (spring suave: sube y escala de
 * 0.94 a 1); sale en el 65 % del tiempo de entrada. Con reducción de
 * movimiento solo hay fundido, sin traslación ni escala.
 */
function Dialogo({ current }: { current: PendingAlert }) {
  const theme = useTheme()
  const { reducir, spring, timing } = useMotionPreference()
  const opacidad = useSharedValue(0)
  const entrada = useSharedValue(reducir ? 1 : 0)
  const cerrando = useRef(false)

  useEffect(() => {
    opacidad.set(withTiming(1, timing('base')))
    if (!reducir) entrada.set(withSpring(1, spring('suave')))
    // Solo al montar: cada alerta es una instancia nueva (key = id).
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

  const cancel = current.buttons.find((b) => b.style === 'cancel')
  const close = (button?: AlertButton) => {
    if (cerrando.current) return
    cerrando.current = true
    const terminar = () => {
      dismiss(current.id)
      button?.onPress?.()
    }
    opacidad.set(
      withTiming(0, { ...timing('base'), duration: duracionSalida(timings.base) }, (fin) => {
        'worklet'
        if (fin) runOnJS(terminar)()
      }),
    )
  }
  // Orden de lectura: la acción principal al final, como en el sistema.
  const ordered = [...current.buttons.filter((b) => b.style === 'cancel'), ...current.buttons.filter((b) => b.style !== 'cancel')]

  return (
    <Modal transparent visible animationType="none" onRequestClose={() => close(cancel)}>
      <View style={styles.backdrop}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.overlay }, styles.velo, estiloVelo]} />
        <Pressable
          accessibilityLabel="Cerrar diálogo"
          style={StyleSheet.absoluteFill}
          onPress={() => close(cancel)}
        />
        <Animated.View
          accessibilityRole="alert"
          aria-modal
          style={[
            styles.card,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.lg },
            theme.shadow.sheet,
            estiloTarjeta,
          ]}
        >
          <Text variant="h3" heading={2}>
            {current.title}
          </Text>
          {current.message ? (
            <Text tone="muted" style={{ marginTop: theme.space.sm }}>
              {current.message}
            </Text>
          ) : null}
          <View style={[styles.actions, { marginTop: theme.space['2xl'], gap: theme.space.sm }]}>
            {ordered.map((b, i) => (
              <View key={`${b.text}-${i}`} style={styles.action}>
                <Button
                  label={b.text ?? 'Aceptar'}
                  size="md"
                  variant={b.style === 'destructive' ? 'danger' : b.style === 'cancel' ? 'secondary' : 'primary'}
                  onPress={() => close(b)}
                />
              </View>
            ))}
          </View>
        </Animated.View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  // Solo web: el velo difumina lo de atrás (§6.1, modales).
  velo: Platform.OS === 'web' ? ({ backdropFilter: 'blur(6px)' } as object) : {},
  card: { width: '100%', maxWidth: 380, padding: 24, borderWidth: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap' },
  action: { flexGrow: 1, flexBasis: 120 },
})
