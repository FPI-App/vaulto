// Lógica pura del SelectorFecha: fechas de calendario como clave 'AAAA-MM-DD'
// (la que guardan los repos en `fecha_limite`), en hora local, sin zonas.

const FORMATO_ES_CO = new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

function dos(n: number): string {
  return String(n).padStart(2, '0')
}

/** Date local → 'AAAA-MM-DD'. */
export function claveDeFecha(fecha: Date): string {
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`
}

/** 'AAAA-MM-DD' → Date local a mediodía, o null si no es una fecha real (p. ej. 2026-02-30). */
export function fechaDeClave(clave: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clave)
  if (!m) return null
  const [anio, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const fecha = new Date(anio, mes - 1, dia, 12, 0, 0)
  if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) return null
  return fecha
}

/** «mié, 6 dic 2026» (es-CO). Devuelve '' si la clave no es válida. */
export function formatearClave(clave: string): string {
  const fecha = fechaDeClave(clave)
  return fecha ? FORMATO_ES_CO.format(fecha).replace(/\./g, '') : ''
}

export type AtajoFecha = 'hoy' | 'en7dias' | 'finDeMes'

export const ETIQUETAS_ATAJO: Record<AtajoFecha, string> = {
  hoy: 'Hoy',
  en7dias: 'En 7 días',
  finDeMes: 'Fin de mes',
}

/** Fecha (clave) de cada atajo respecto de `hoy`. Fin de mes es el último día del mes de `hoy`. */
export function fechaDeAtajo(atajo: AtajoFecha, hoy: Date = new Date()): string {
  switch (atajo) {
    case 'hoy':
      return claveDeFecha(hoy)
    case 'en7dias':
      return claveDeFecha(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 7))
    case 'finDeMes':
      return claveDeFecha(new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0))
  }
}

/** Atajo que corresponde exactamente a la clave dada (para marcar el chip activo), o null. */
export function atajoActivo(clave: string, hoy: Date = new Date()): AtajoFecha | null {
  const atajos: AtajoFecha[] = ['hoy', 'en7dias', 'finDeMes']
  return atajos.find((a) => fechaDeAtajo(a, hoy) === clave) ?? null
}
