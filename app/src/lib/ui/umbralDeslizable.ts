// Umbrales de gestos (lógica pura): FilaDeslizable y BottomSheet. Los componentes
// llaman a estas funciones desde worklets (por eso llevan la directiva); aquí se prueban sin dispositivo.

/** Fracción del ancho de la acción que hay que arrastrar para «armar» la acción. */
export const FRACCION_UMBRAL = 0.6
/** Velocidad (dp/s) que, hacia el lado de la acción, también la arma. */
export const VELOCIDAD_ARMAR = 800
/** Resistencia: pasado el ancho de la acción, el arrastre rinde esta fracción. */
export const RESISTENCIA = 0.35

export type LadoDeslizable = 'izquierda' | 'derecha' | null

/** Arrastre con resistencia: lineal hasta `maximo`, luego amortiguado. Conserva el signo. */
export function arrastreConResistencia(dx: number, maximoIzq: number, maximoDer: number): number {
  'worklet'
  if (dx < 0) {
    const limite = Math.max(maximoIzq, 0)
    const exceso = -dx - limite
    return exceso > 0 ? -(limite + exceso * RESISTENCIA) : dx
  }
  const limite = Math.max(maximoDer, 0)
  const exceso = dx - limite
  return exceso > 0 ? limite + exceso * RESISTENCIA : dx
}

/** Cantidad (>=0) a partir de la cual el arrastre cruza el umbral para un ancho de acción dado. */
export function umbralDe(anchoAccion: number): number {
  'worklet'
  return anchoAccion * FRACCION_UMBRAL
}

/** `true` si el desplazamiento absoluto ya cruzó el umbral de ese lado. */
export function cruzoUmbral(desplazamiento: number, anchoIzq: number, anchoDer: number): LadoDeslizable {
  'worklet'
  if (desplazamiento < 0 && anchoIzq > 0 && -desplazamiento >= umbralDe(anchoIzq)) return 'izquierda'
  if (desplazamiento > 0 && anchoDer > 0 && desplazamiento >= umbralDe(anchoDer)) return 'derecha'
  return null
}

/**
 * Al soltar: qué lado se ejecuta. Se ejecuta si se cruzó el umbral, o si el
 * gesto fue un lanzamiento rápido hacia ese lado con un recorrido mínimo.
 * Devuelve `null` para volver a reposo con spring.
 */
export function ladoAlSoltar(desplazamiento: number, velocidad: number, anchoIzq: number, anchoDer: number): LadoDeslizable {
  'worklet'
  const cruzado = cruzoUmbral(desplazamiento, anchoIzq, anchoDer)
  if (cruzado) return cruzado
  if (desplazamiento < 0 && anchoIzq > 0 && velocidad <= -VELOCIDAD_ARMAR && -desplazamiento >= umbralDe(anchoIzq) / 2) return 'izquierda'
  if (desplazamiento > 0 && anchoDer > 0 && velocidad >= VELOCIDAD_ARMAR && desplazamiento >= umbralDe(anchoDer) / 2) return 'derecha'
  return null
}

/** Velocidad vertical (dp/s) hacia abajo que cierra una hoja aunque el recorrido sea corto. */
export const VELOCIDAD_CERRAR_HOJA = 900

/** ¿Ya se arrastró lo suficiente para que, al soltar, la hoja se cierre? */
export function hojaCruzoUmbral(desplazamientoY: number, alto: number, fraccion: number): boolean {
  'worklet'
  return alto > 0 && desplazamientoY >= alto * fraccion
}

/** Al soltar la hoja: cerrar si cruzó el umbral o si fue un lanzamiento hacia abajo. */
export function hojaDebeCerrar(desplazamientoY: number, velocidadY: number, alto: number, fraccion: number): boolean {
  'worklet'
  if (desplazamientoY <= 0) return false
  return hojaCruzoUmbral(desplazamientoY, alto, fraccion) || velocidadY >= VELOCIDAD_CERRAR_HOJA
}

/** Fracción del ancho que hay que deslizar un aviso para descartarlo. */
export const FRACCION_DESCARTE_AVISO = 0.4

/** Al soltar un aviso (Snackbar): se descarta si se deslizó lo suficiente o fue un lanzamiento lateral. */
export function avisoDebeDescartarse(desplazamientoX: number, velocidadX: number, ancho: number): boolean {
  'worklet'
  return Math.abs(desplazamientoX) >= ancho * FRACCION_DESCARTE_AVISO || Math.abs(velocidadX) >= VELOCIDAD_ARMAR
}
