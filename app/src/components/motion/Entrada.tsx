import type { ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'
import Animated from 'react-native-reanimated'

import { usePresetsMotion } from '@/lib/motion/presets'

/**
 * Contenedor que entra con fundido + desplazamiento corto (solo fundido con
 * reducción). `indice` escalona listas: los primeros seis elementos se
 * retrasan 40 ms cada uno; del sexto en adelante entran juntos.
 */
export function Entrada({
  indice = 0,
  salida = false,
  style,
  children,
}: {
  indice?: number
  /** También anima la salida cuando el elemento se desmonta. */
  salida?: boolean
  style?: StyleProp<ViewStyle>
  children: ReactNode
}) {
  const { entradaContenido, salidaContenido } = usePresetsMotion()
  return (
    <Animated.View entering={entradaContenido(indice)} exiting={salida ? salidaContenido : undefined} style={style}>
      {children}
    </Animated.View>
  )
}

/**
 * Fila de una lista que anima altas y bajas: entra y sale con fundido y el
 * resto de filas se acomoda con un spring suave (`LinearTransition`).
 * Para usar dentro de un contenedor `Animated.View` con `layout`, o como
 * `renderItem` de una lista donde cambian los elementos.
 */
export function FilaAnimada({
  indice = 0,
  entrar = true,
  style,
  children,
}: {
  indice?: number
  /** `false` omite la entrada (filas que aparecen al desplazarse) pero conserva salida y acomodo. */
  entrar?: boolean
  style?: StyleProp<ViewStyle>
  children: ReactNode
}) {
  const { entradaContenido, salidaContenido, layoutLista } = usePresetsMotion()
  return (
    <Animated.View entering={entrar ? entradaContenido(indice) : undefined} exiting={salidaContenido} layout={layoutLista} style={style}>
      {children}
    </Animated.View>
  )
}
