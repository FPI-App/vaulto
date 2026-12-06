// Lógica pura del sistema de motion (#61): sin React ni Reanimated, para probarla en node.
import {
  desplazamiento,
  duracionRealSpring,
  escala,
  escalonado,
  springs,
  timings,
  type NombreSpring,
  type NombreTiming,
} from '@/theme/motion'

/** Config de spring por duración perceptual (`withSpring({ duration, dampingRatio })`). */
export interface ConfigSpring {
  duration: number
  dampingRatio: number
}

/** Config de timing: la curva se añade en el hook, que es el que conoce Reanimated. */
export interface ConfigTiming {
  duration: number
}

/** Reducir movimiento rige si lo pide el sistema o la preferencia de la app. */
export function resolverReduccion(sistema: boolean, preferencia: boolean): boolean {
  return sistema || preferencia
}

/**
 * Con reducción los springs pierden el rebote y se acortan al mínimo; las
 * primitivas, además, no trasladan ni escalan (ver `desplazar` y `escalar`).
 */
export function configSpring(nombre: NombreSpring, reducir: boolean): ConfigSpring {
  if (reducir) return { duration: Math.round(timings.rapida / 1.5), dampingRatio: 1 }
  return { ...springs[nombre] }
}

/** Los fundidos se conservan con reducción: son el único movimiento permitido. */
export function configTiming(nombre: NombreTiming): ConfigTiming {
  return { duration: timings[nombre] }
}

/** Distancia de traslación: cero con reducción. */
export function desplazar(distancia: keyof typeof desplazamiento | number, reducir: boolean): number {
  if (reducir) return 0
  return typeof distancia === 'number' ? distancia : desplazamiento[distancia]
}

/** Escala inicial de una entrada: 1 con reducción; nunca menor a la mínima (nada nace de 0). */
export function escalar(valor: number, reducir: boolean): number {
  if (reducir) return 1
  return Math.min(1, Math.max(escala.minimaEntrada, valor))
}

/** Retraso de la fila `indice` en una lista escalonada; del sexto en adelante comparten retraso. */
export function retrasoEscalonado(indice: number, reducir: boolean): number {
  if (reducir || indice <= 0) return 0
  return Math.min(Math.floor(indice), escalonado.maximo - 1) * escalonado.paso
}

/** Duración real máxima (ms) de un spring con su retraso, para validar el tope de 400 ms. */
export function duracionRealConfig(config: ConfigSpring): number {
  return duracionRealSpring(config.duration)
}

/** Número de fotogramas del conteo de una cifra. */
export const FOTOGRAMAS_CIFRA = 14

/**
 * Valores intermedios (con ease-out cúbico) entre `desde` y `hasta`.
 * El primero es `desde` y el último exactamente `hasta`. Los formatea la UI.
 */
export function fotogramasCifra(desde: number, hasta: number, cantidad = FOTOGRAMAS_CIFRA): number[] {
  const n = Math.max(2, Math.floor(cantidad))
  return Array.from({ length: n }, (_, i) => {
    if (i === n - 1) return hasta
    const t = i / (n - 1)
    const suave = 1 - (1 - t) ** 3
    return desde + (hasta - desde) * suave
  })
}
