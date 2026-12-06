// Tokens de movimiento (#61, ADR 0002). Datos puros, sin dependencias nativas:
// la lógica que los usa se prueba en node (`lib/motion/*.test.ts`).
//
// Regla de duración: los springs se declaran por duración perceptual
// (`duration` + `dampingRatio`). En Reanimated 4 la duración real es
// 1,5 × `duration`, así que `duration` ≤ 266 mantiene el movimiento ≤ 400 ms.

/** Factor entre la duración perceptual de un spring y su duración real en Reanimated 4. */
export const FACTOR_DURACION_SPRING = 1.5

/** Tope de duración real de cualquier movimiento de interfaz. */
export const DURACION_MAXIMA = 400

/** Proporción de la salida respecto a la entrada: se sale más rápido de lo que se entra (60–70 %). */
export const PROPORCION_SALIDA = 0.65

export const springs = {
  /** Sin rebote. Entradas de contenido, paneles, cifras. Real ≈ 360 ms. */
  suave: { duration: 240, dampingRatio: 1 },
  /** Leve rebote. Celebraciones y confirmaciones. Real ≈ 390 ms. */
  expresivo: { duration: 260, dampingRatio: 0.75 },
  /** Casi sin rebote y rápido. Respuesta al tacto (presionar). Real ≈ 270 ms. */
  firme: { duration: 180, dampingRatio: 0.9 },
} as const

export const timings = {
  /** Micro-feedback y salidas. */
  rapida: 120,
  /** Fundidos y entradas de contenido. */
  base: 200,
  /** Trazos, conteo de cifras y transiciones mayores. */
  lenta: 280,
} as const

/** Distancias de desplazamiento estándar, en dp. */
export const desplazamiento = {
  corto: 8,
  medio: 16,
  largo: 24,
} as const

export const escala = {
  /** Escala al presionar. */
  presionar: 0.97,
  /** Nada nace de escala 0: mínimo al aparecer. */
  minimaEntrada: 0.9,
} as const

/** Escalonado de listas: pocos elementos con retraso, el resto entra junto. */
export const escalonado = {
  paso: 40,
  maximo: 6,
} as const

/** Curva de marca (ease-out rápido, sin rebote): cubic-bezier(0.22, 1, 0.36, 1). */
export const curva = [0.22, 1, 0.36, 1] as const

export type NombreSpring = keyof typeof springs
export type NombreTiming = keyof typeof timings

/** Duración real (ms) de un spring declarado por duración perceptual. */
export function duracionRealSpring(duracionPerceptual: number): number {
  return Math.round(duracionPerceptual * FACTOR_DURACION_SPRING)
}

/** Duración de salida a partir de la de entrada (60–70 %; usamos 65 %). */
export function duracionSalida(duracionEntrada: number): number {
  return Math.round(duracionEntrada * PROPORCION_SALIDA)
}

/**
 * Movimiento: tokens v2. Se conservan `durationFast/Base/Slow` y `easing` del
 * v1 para no romper usos existentes.
 */
export const motion = {
  durationFast: 150,
  durationBase: 200,
  durationSlow: 250,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  springs,
  timings,
  desplazamiento,
  escala,
  escalonado,
  curva,
} as const
