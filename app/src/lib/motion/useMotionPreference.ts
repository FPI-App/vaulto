import { useMemo } from 'react'
import { Easing, ReduceMotion, useReducedMotion, type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated'

import { usePreferencia } from '@/lib/preferencias'
import { curva, type NombreSpring, type NombreTiming } from '@/theme/motion'

import { configSpring, configTiming, desplazar, escalar, resolverReduccion, retrasoEscalonado } from './config'

/** Curva de marca (§7): ease-out rápido, sin rebote. */
export const EASE = Easing.bezier(...curva)

export interface MotionPreference {
  /** Solo fundidos: sin traslación, escala ni rebote. */
  reducir: boolean
  /** Config lista para `withSpring`. */
  spring: (nombre: NombreSpring) => WithSpringConfig
  /** Config lista para `withTiming`. */
  timing: (nombre: NombreTiming) => WithTimingConfig
  /** Traslación en dp: 0 con reducción. */
  desplazar: (distancia: Parameters<typeof desplazar>[0]) => number
  /** Escala inicial de una entrada: 1 con reducción. */
  escalar: (valor: number) => number
  /** Retraso del elemento `indice` en una lista escalonada. */
  retraso: (indice: number) => number
}

/**
 * Combina «reducir movimiento» del sistema con la preferencia «Reducir
 * animaciones» de la app. Las configs llevan `ReduceMotion.Never` porque la
 * reducción se decide aquí: así los fundidos se conservan aunque el sistema
 * pida reducir (Reanimated, por defecto, saltaría directo al valor final).
 */
export function useMotionPreference(): MotionPreference {
  const sistema = useReducedMotion()
  const [preferencia] = usePreferencia('reducirAnimaciones')
  const reducir = resolverReduccion(sistema, preferencia)
  return useMemo<MotionPreference>(
    () => ({
      reducir,
      spring: (nombre) => ({ ...configSpring(nombre, reducir), reduceMotion: ReduceMotion.Never }),
      timing: (nombre) => ({ ...configTiming(nombre), easing: EASE, reduceMotion: ReduceMotion.Never }),
      desplazar: (distancia) => desplazar(distancia, reducir),
      escalar: (valor) => escalar(valor, reducir),
      retraso: (indice) => retrasoEscalonado(indice, reducir),
    }),
    [reducir],
  )
}
