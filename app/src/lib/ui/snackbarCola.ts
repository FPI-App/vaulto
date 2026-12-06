// Cola del Snackbar (lógica pura, sin React): un aviso a la vez, los demás
// esperan en orden. El componente (`components/Snackbar.tsx`) solo pinta y
// maneja el temporizador y el gesto.

/** Duración por defecto de un aviso. */
export const DURACION_SNACKBAR_MS = 5000
/** Tope de la duración pedida: un aviso no debe quedarse indefinidamente. */
export const DURACION_MAXIMA_SNACKBAR_MS = 15000
/** Piso: con menos tiempo no da para leer ni tocar «Deshacer». */
export const DURACION_MINIMA_SNACKBAR_MS = 2000
/** Tras soltar el dedo (pausa) queda al menos este tiempo para decidir. */
export const REANUDACION_MINIMA_MS = 1500
/** Avisos en espera como máximo; al pasarse se descartan los más antiguos. */
export const MAX_PENDIENTES = 3

export interface AccionSnackbar {
  /** Texto del botón: «Deshacer». */
  etiqueta: string
  /** Se llama al presionar; el aviso se cierra solo. */
  alPresionar: () => void
}

export interface EntradaSnackbar {
  mensaje: string
  accion?: AccionSnackbar
  /** Milisegundos visible. Por defecto 5000; se limita entre 2000 y 15000. */
  duracionMs?: number
}

export interface AvisoSnackbar {
  id: number
  mensaje: string
  accion?: AccionSnackbar
  duracionMs: number
}

export interface EstadoCola {
  actual: AvisoSnackbar | null
  pendientes: AvisoSnackbar[]
  siguienteId: number
}

export const colaVacia: EstadoCola = { actual: null, pendientes: [], siguienteId: 1 }

export function normalizarDuracion(duracionMs?: number): number {
  if (duracionMs === undefined || !Number.isFinite(duracionMs)) return DURACION_SNACKBAR_MS
  return Math.min(DURACION_MAXIMA_SNACKBAR_MS, Math.max(DURACION_MINIMA_SNACKBAR_MS, Math.round(duracionMs)))
}

/** Agrega un aviso: pasa a ser el actual si no hay uno; si no, espera su turno. */
export function encolar(estado: EstadoCola, entrada: EntradaSnackbar): EstadoCola {
  const aviso: AvisoSnackbar = {
    id: estado.siguienteId,
    mensaje: entrada.mensaje,
    accion: entrada.accion,
    duracionMs: normalizarDuracion(entrada.duracionMs),
  }
  if (!estado.actual) return { actual: aviso, pendientes: estado.pendientes, siguienteId: estado.siguienteId + 1 }
  const pendientes = [...estado.pendientes, aviso].slice(-MAX_PENDIENTES)
  return { ...estado, pendientes, siguienteId: estado.siguienteId + 1 }
}

/** Cierra el aviso `id` (si sigue siendo el actual) y avanza al siguiente. Ignora ids viejos. */
export function descartar(estado: EstadoCola, id: number): EstadoCola {
  if (!estado.actual || estado.actual.id !== id) return estado
  const [siguiente, ...resto] = estado.pendientes
  return { ...estado, actual: siguiente ?? null, pendientes: resto }
}

/** Vacía la cola (p. ej. al cerrar sesión). */
export function vaciar(estado: EstadoCola): EstadoCola {
  return { ...estado, actual: null, pendientes: [] }
}

/** Tiempo que le queda a un aviso tras estar visible `transcurridoMs` en pausa/reanudación. */
export function tiempoRestante(restanteMs: number, transcurridoMs: number): number {
  return Math.max(REANUDACION_MINIMA_MS, restanteMs - Math.max(0, transcurridoMs))
}
