import { FadeIn, FadeInDown, FadeOut, FadeOutDown, LinearTransition, ReduceMotion } from 'react-native-reanimated'

import { desplazamiento, duracionSalida, springs, timings } from '@/theme/motion'

import { useMotionPreference } from './useMotionPreference'

/**
 * Presets de layout animation (`entering`, `exiting`, `layout`). Corren en el
 * hilo de UI. Con reducción solo hay fundido.
 *
 * Uso: `<Animated.View entering={entradaContenido(i)} exiting={salidaContenido} layout={layoutLista} />`
 */
export function usePresetsMotion() {
  const { reducir, retraso } = useMotionPreference()

  /** Fundido + desplazamiento corto hacia arriba; escalonado si se pasa `indice`. */
  const entradaContenido = (indice = 0) => {
    const base = reducir
      ? FadeIn.duration(timings.base)
      : FadeInDown.springify()
          .duration(springs.suave.duration)
          .dampingRatio(springs.suave.dampingRatio)
          .withInitialValues({ opacity: 0, transform: [{ translateY: desplazamiento.medio }] })
    return base.delay(retraso(indice)).reduceMotion(ReduceMotion.Never)
  }

  /** Salida: 65 % de la entrada, fundido + desplazamiento corto. */
  const salidaContenido = reducir
    ? FadeOut.duration(duracionSalida(timings.base)).reduceMotion(ReduceMotion.Never)
    : FadeOutDown.duration(duracionSalida(timings.base))
        .withTargetValues({ opacity: 0, transform: [{ translateY: desplazamiento.corto }] })
        .reduceMotion(ReduceMotion.Never)

  /** Altas y bajas de filas: el resto de la lista se acomoda con un spring suave. */
  const layoutLista = reducir
    ? undefined
    : LinearTransition.springify().duration(springs.suave.duration).dampingRatio(springs.suave.dampingRatio)

  return { reducir, entradaContenido, salidaContenido, layoutLista }
}
