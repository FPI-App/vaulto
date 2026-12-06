// Entrada «desde el origen» (tarjeta → detalle) sin Shared Element Transitions,
// que siguen tras un flag experimental en Reanimated 4.2–4.7. Al presionar una
// fila se guarda su rect; la pantalla de detalle lo consume y entra con
// fundido + escala suave + traslación corta nacidos de ese punto.
import { desplazamiento, escala } from '@/theme/motion'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface Ventana {
  width: number
  height: number
}

/** El rect vale solo un instante: si no se navega pronto, se ignora. */
export const VIGENCIA_ORIGEN_MS = 1500

/** Escala inicial del detalle: leve, nunca por debajo del mínimo de entrada. */
export const ESCALA_ORIGEN = 0.94

let pendiente: { rect: Rect; instante: number } | null = null

export function registrarOrigen(rect: Rect, ahora = Date.now()): void {
  pendiente = { rect, instante: ahora }
}

/** Devuelve el rect vigente y lo consume (una navegación, un uso). */
export function consumirOrigen(ahora = Date.now()): Rect | null {
  const actual = pendiente
  pendiente = null
  if (!actual || ahora - actual.instante > VIGENCIA_ORIGEN_MS) return null
  return actual.rect
}

export interface EntradaOrigen {
  /** Traslación vertical inicial en dp (positiva: el origen está más abajo). */
  desdeY: number
  escalaInicial: number
  /** Punto de crecimiento, en porcentaje de la ventana. */
  origenX: string
  origenY: string
}

/** Geometría de la entrada. Con reducción no hay traslación ni escala: solo fundido. */
export function calcularEntradaOrigen(rect: Rect, ventana: Ventana, reducir: boolean): EntradaOrigen {
  const cx = Math.min(1, Math.max(0, (rect.x + rect.width / 2) / ventana.width))
  const cy = Math.min(1, Math.max(0, (rect.y + rect.height / 2) / ventana.height))
  return {
    desdeY: reducir ? 0 : Math.round((cy - 0.5) * 2 * desplazamiento.largo),
    escalaInicial: reducir ? 1 : Math.max(escala.minimaEntrada, ESCALA_ORIGEN),
    origenX: `${Math.round(cx * 100)}%`,
    origenY: `${Math.round(cy * 100)}%`,
  }
}
