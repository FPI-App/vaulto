import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useState } from 'react'
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'

import { withAlpha } from '@/components/IconBadge'
import { useMotionPreference } from '@/lib/motion/useMotionPreference'
import { useTheme } from '@/theme'

/** Ciclo del brillo. Es el único movimiento en bucle de la app: solo para carga. */
const CICLO_MS = 1300
/** Con reducción de movimiento: pulso lento de opacidad (solo fundido, sin desplazamiento). */
const CICLO_PULSO_MS = 1800
const OPACIDAD_PULSO_MIN = 0.55

/**
 * Bloque de carga con brillo que cruza. Con reducción de movimiento el brillo
 * no se desplaza: el bloque hace un pulso lento de opacidad (un fundido, no un
 * movimiento), para que la carga no parezca congelada. Decorativo: oculto al
 * lector de pantalla; quien lo agrupe debe etiquetar el conjunto (ver
 * `CargandoLista`).
 */
export function Skeleton({
  width = '100%',
  height = 16,
  radius,
  style,
}: {
  width?: DimensionValue
  height?: number
  radius?: number
  style?: StyleProp<ViewStyle>
}) {
  const theme = useTheme()
  const { reducir } = useMotionPreference()
  const [ancho, setAncho] = useState(0)
  const progreso = useSharedValue(0)
  const pulso = useSharedValue(1)

  useEffect(() => {
    if (reducir) {
      cancelAnimation(progreso)
      progreso.set(0)
      pulso.set(
        withRepeat(
          withTiming(OPACIDAD_PULSO_MIN, { duration: CICLO_PULSO_MS, easing: Easing.inOut(Easing.ease), reduceMotion: ReduceMotion.Never }),
          -1,
          true,
        ),
      )
      return () => cancelAnimation(pulso)
    }
    pulso.set(1)
    progreso.set(
      withRepeat(withTiming(1, { duration: CICLO_MS, easing: Easing.inOut(Easing.ease), reduceMotion: ReduceMotion.Never }), -1, false),
    )
    return () => cancelAnimation(progreso)
  }, [reducir, progreso, pulso])

  const banda = Math.max(ancho * 0.6, 60)
  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateX: -banda + progreso.get() * (ancho + banda) }],
  }))

  const estiloPulso = useAnimatedStyle(() => ({ opacity: pulso.get() }))
  const brillo = theme.mode === 'dark' ? 0.08 : 0.55
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setAncho(e.nativeEvent.layout.width)}
      style={[
        { width, height, borderRadius: radius ?? theme.radius.sm, backgroundColor: theme.colors.surface2, overflow: 'hidden' },
        style,
        estiloPulso,
      ]}
    >
      {reducir || ancho === 0 ? null : (
        <Animated.View style={[StyleSheet.absoluteFill, { width: banda }, estilo]}>
          <LinearGradient
            colors={[withAlpha(theme.colors.surface, 0), withAlpha(theme.colors.surface, brillo), withAlpha(theme.colors.surface, 0)]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </Animated.View>
  )
}

/** Líneas de texto en carga; la última es más corta, como un párrafo real. */
export function SkeletonTexto({ lineas = 3, altoLinea = 14 }: { lineas?: number; altoLinea?: number }) {
  const theme = useTheme()
  return (
    <View style={{ gap: theme.space.sm }}>
      {Array.from({ length: lineas }, (_, i) => (
        <Skeleton key={i} width={i === lineas - 1 && lineas > 1 ? '60%' : '100%'} height={altoLinea} />
      ))}
    </View>
  )
}

/** Círculo en carga (avatar, ícono redondo). */
export function SkeletonCirculo({ size }: { size?: number }) {
  const theme = useTheme()
  const lado = size ?? theme.component.iconBadge.size
  return <Skeleton width={lado} height={lado} radius={theme.radius.full} />
}

/** Tarjeta en carga: superficie de `Card` con título, cifra y dos líneas. */
export function SkeletonTarjeta() {
  const theme = useTheme()
  return (
    <View
      style={{
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: theme.space.lg,
        gap: theme.space.md,
      }}
    >
      <Skeleton width="30%" height={theme.typography.scale.caption.fontSize} />
      <Skeleton width="55%" height={theme.typography.scale.display.fontSize} radius={theme.radius.md} />
      <SkeletonTexto lineas={2} altoLinea={theme.typography.scale.caption.fontSize} />
    </View>
  )
}

/** Fila de lista en carga: ícono + dos líneas + cifra, con la medida de `ListRow`. */
export function SkeletonFila() {
  const theme = useTheme()
  return (
    <View
      style={[
        styles.fila,
        { gap: theme.space.md, paddingVertical: theme.space.md, minHeight: theme.component.listRow.minHeight },
      ]}
    >
      <Skeleton width={theme.component.iconBadge.size} height={theme.component.iconBadge.size} radius={theme.radius.md} />
      <View style={{ flex: 1, gap: theme.space.sm }}>
        <Skeleton width="55%" height={14} />
        <Skeleton width="35%" height={11} />
      </View>
      <Skeleton width={72} height={16} />
    </View>
  )
}

/** `filas` filas en carga, sin tarjeta (para ir dentro de una). Anuncia «Cargando» una sola vez. */
export function FilasCargando({ filas = 3, etiqueta = 'Cargando' }: { filas?: number; etiqueta?: string }) {
  const theme = useTheme()
  return (
    <View accessible accessibilityLabel={etiqueta} accessibilityRole="progressbar">
      {Array.from({ length: filas }, (_, i) => (
        <View
          key={i}
          style={i < filas - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.border }}
        >
          <SkeletonFila />
        </View>
      ))}
    </View>
  )
}

/** Tarjeta con `filas` filas en carga. */
export function CargandoLista({ filas = 3, etiqueta = 'Cargando' }: { filas?: number; etiqueta?: string }) {
  const theme = useTheme()
  return (
    <View
      style={{
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
        paddingHorizontal: theme.space.lg,
      }}
    >
      <FilasCargando filas={filas} etiqueta={etiqueta} />
    </View>
  )
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center' },
})
