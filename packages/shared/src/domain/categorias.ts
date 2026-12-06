// Catálogo de categorías: íconos y colores permitidos + set sugerido por defecto.
//
// El ícono se guarda como nombre Lucide en kebab-case (columna `icono`) y el
// color como hex (columna `color`). Se restringen a un catálogo cerrado para que
// la UI pueda mapear cada nombre a un componente sin cargar los ~1.600 íconos y
// para garantizar contraste ≥ 3:1 (WCAG 1.4.11) en tema claro y oscuro.

import type { TipoCategoria } from '../types'
import { uuidV5 } from './uuid'

export const ICONOS_CATEGORIA = [
  'shopping-cart',
  'house',
  'zap',
  'bus',
  'car',
  'utensils',
  'heart-pulse',
  'film',
  'graduation-cap',
  'shirt',
  'smartphone',
  'plane',
  'paw-print',
  'dumbbell',
  'baby',
  'wrench',
  'receipt',
  'gift',
  'briefcase',
  'hand-coins',
  'trending-up',
  'piggy-bank',
  'banknote',
  'ellipsis',
] as const

export type IconoCategoria = (typeof ICONOS_CATEGORIA)[number]

/**
 * Paleta de categorías (orden de presentación). Evita los tonos de los colores
 * financieros (ingreso verde, gasto rojo, deuda violeta, alerta ámbar, éxito cian)
 * para que una categoría no compita con el significado del dinero.
 */
export const COLORES_CATEGORIA = [
  '#EA580C', // naranja
  '#A16207', // mostaza
  '#9A5B34', // café
  '#DB2777', // rosa
  '#C026D3', // fucsia
  '#2563EB', // azul
  '#4363D8', // índigo
  '#0284C7', // cielo
  '#78716C', // piedra
  '#64748B', // pizarra
] as const

/** Colores retirados de la paleta: siguen siendo válidos en registros existentes. */
export const COLORES_CATEGORIA_LEGADO = [
  '#DC2626',
  '#B45309',
  '#16A34A',
  '#0D9488',
  '#0891B2',
  '#8B5CF6',
] as const

/** Acepta la paleta vigente y la legada (no rompe registros existentes ni su edición). */
export function esColorCategoriaValido(color: string | null | undefined): boolean {
  return (
    (COLORES_CATEGORIA as readonly string[]).includes(color ?? '') ||
    (COLORES_CATEGORIA_LEGADO as readonly string[]).includes(color ?? '')
  )
}

/** Color nuevo al que migra cada color legado en categorías personalizadas. */
export const MIGRACION_COLOR_LEGADO: Readonly<Record<string, string>> = {
  '#DC2626': '#C026D3',
  '#16A34A': '#A16207',
  '#8B5CF6': '#4363D8',
  '#0891B2': '#0284C7',
  '#0D9488': '#0284C7',
  '#B45309': '#9A5B34',
}

/** Colores por defecto anteriores de cada sugerida (por slug), para la migración. */
export const COLORES_ANTERIORES_SUGERIDAS: Readonly<Record<string, string>> = {
  'egreso/mercado': '#16A34A',
  'egreso/arriendo': '#2563EB',
  'egreso/servicios': '#B45309',
  'egreso/transporte': '#0891B2',
  'egreso/restaurantes': '#EA580C',
  'egreso/salud': '#DC2626',
  'egreso/entretenimiento': '#8B5CF6',
  'egreso/educacion': '#0D9488',
  'egreso/ropa': '#DB2777',
  'egreso/otros': '#64748B',
  'ingreso/salario': '#16A34A',
  'ingreso/negocio': '#0D9488',
  'ingreso/inversiones': '#2563EB',
  'ingreso/regalos': '#DB2777',
  'ingreso/otros': '#64748B',
}

export const ICONO_CATEGORIA_FALLBACK: IconoCategoria = 'ellipsis'
export const COLOR_CATEGORIA_FALLBACK = '#64748B'

export function esIconoCategoria(valor: string | null | undefined): valor is IconoCategoria {
  return (ICONOS_CATEGORIA as readonly string[]).includes(valor ?? '')
}

export interface CategoriaSugerida {
  /** Clave estable de la sugerencia: alimenta el id determinista. No cambiarla. */
  slug: string
  nombre: string
  tipo: TipoCategoria
  icono: IconoCategoria
  color: string
}

export const CATEGORIAS_POR_DEFECTO: readonly CategoriaSugerida[] = [
  { slug: 'egreso/mercado', nombre: 'Mercado', tipo: 'egreso', icono: 'shopping-cart', color: '#A16207' },
  { slug: 'egreso/arriendo', nombre: 'Arriendo', tipo: 'egreso', icono: 'house', color: '#2563EB' },
  { slug: 'egreso/servicios', nombre: 'Servicios', tipo: 'egreso', icono: 'zap', color: '#78716C' },
  { slug: 'egreso/transporte', nombre: 'Transporte', tipo: 'egreso', icono: 'bus', color: '#0284C7' },
  { slug: 'egreso/restaurantes', nombre: 'Restaurantes', tipo: 'egreso', icono: 'utensils', color: '#EA580C' },
  { slug: 'egreso/salud', nombre: 'Salud', tipo: 'egreso', icono: 'heart-pulse', color: '#C026D3' },
  { slug: 'egreso/entretenimiento', nombre: 'Entretenimiento', tipo: 'egreso', icono: 'film', color: '#4363D8' },
  { slug: 'egreso/educacion', nombre: 'Educación', tipo: 'egreso', icono: 'graduation-cap', color: '#9A5B34' },
  { slug: 'egreso/ropa', nombre: 'Ropa', tipo: 'egreso', icono: 'shirt', color: '#DB2777' },
  { slug: 'egreso/otros', nombre: 'Otros gastos', tipo: 'egreso', icono: 'ellipsis', color: '#64748B' },
  { slug: 'ingreso/salario', nombre: 'Salario', tipo: 'ingreso', icono: 'briefcase', color: '#2563EB' },
  { slug: 'ingreso/negocio', nombre: 'Negocio', tipo: 'ingreso', icono: 'hand-coins', color: '#A16207' },
  { slug: 'ingreso/inversiones', nombre: 'Inversiones', tipo: 'ingreso', icono: 'trending-up', color: '#4363D8' },
  { slug: 'ingreso/regalos', nombre: 'Regalos', tipo: 'ingreso', icono: 'gift', color: '#DB2777' },
  { slug: 'ingreso/otros', nombre: 'Otros ingresos', tipo: 'ingreso', icono: 'ellipsis', color: '#64748B' },
]

/**
 * Id determinista de una categoría sugerida dentro de un espacio. Dos
 * dispositivos que siembren offline el mismo espacio generan los mismos ids, y
 * el upsert del sync los funde en vez de duplicar categorías.
 */
export function idCategoriaSugerida(espacioId: string, slug: string): string {
  return uuidV5(`vaulto:categoria:${slug}`, espacioId)
}
