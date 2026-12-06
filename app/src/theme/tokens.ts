// Tokens de diseño de Vaulto v2, en tres capas:
//   1. Primitivos (`primitivos.ts`): valores crudos de la paleta C · Pulso.
//   2. Semánticos (este archivo): superficies, texto, acción, financiero, foco,
//      resueltos por tema claro/oscuro.
//   3. Componente (`component`): medidas por componente, sin números mágicos.
// Fuente de verdad: docs/marca/ (manual de marca, #59) y
// docs/decisiones/0002-diseno-fase-d.md. Regla de marca: el color comunica
// estado y dinero, no decora. Todo par texto/fondo cumple WCAG AA; lo vigila
// `contraste.test.ts`.

import { motion } from './motion'
import {
  acento,
  blanco,
  financieroClaro,
  financieroOscuro,
  fonts,
  neutrosClaro,
  neutrosOscuro,
  primario,
  radius,
  space,
} from './primitivos'

export { fonts, motion, radius, space }

/** Escala tonal del primario (50–950). */
export const brand = primario

/** Ámbar luz. Acento muy escaso (destello en logo, hito de meta). */
export const accent = acento

export const financialLight = financieroClaro
export const financialDark = financieroOscuro

/**
 * Sobre superficies de marca fijas (logo, halos). El texto secundario va al
 * 92 % de blanco: AA sobre primario 600/700.
 */
export const onBrand = {
  text: blanco,
  textMuted: 'rgba(255,255,255,0.92)',
  halo: 'rgba(255,255,255,0.08)',
  haloAccent: 'rgba(245,158,11,0.10)',
} as const

/** Padding lateral de pantalla y touch target mínimo (no negociable: 48×48 dp, Material). */
export const layout = {
  screenPadding: 16,
  minTouchTarget: 48,
} as const

/**
 * Tipografía. Texto en Plus Jakarta Sans; cifras y display en Space Grotesk.
 * Montos con tabular-nums y formato COP (`$ 1.250.000`). Máx. 3 pesos por
 * pantalla. Nada crítico < 12px.
 */
export const typography = {
  fontFamily: fonts.regular,
  fonts,
  scale: {
    hero: { fontSize: 38, lineHeight: 46, fontFamily: fonts.displayBold, letterSpacing: -0.8 },
    display: { fontSize: 34, lineHeight: 40, fontFamily: fonts.displayBold, letterSpacing: -0.6 },
    h1: { fontSize: 28, lineHeight: 34, fontFamily: fonts.bold, letterSpacing: -0.4 },
    h2: { fontSize: 22, lineHeight: 28, fontFamily: fonts.semibold, letterSpacing: -0.2 },
    h3: { fontSize: 18, lineHeight: 24, fontFamily: fonts.semibold },
    bodyLg: { fontSize: 16, lineHeight: 24, fontFamily: fonts.regular },
    body: { fontSize: 14, lineHeight: 20, fontFamily: fonts.regular },
    label: { fontSize: 13, lineHeight: 16, fontFamily: fonts.medium },
    caption: { fontSize: 12, lineHeight: 16, fontFamily: fonts.regular },
  },
} as const

/** Montos: siempre dígitos tabulares para que las columnas alineen. */
export const tabularNums = { fontVariant: ['tabular-nums' as const] }

/**
 * Elevación. Las superficies son planas y se separan con capas tonales
 * (bg → surface → surface2) y borde. Solo lo que flota lleva sombra, muy suave.
 */
export const shadow = {
  /** Botón de acción flotante. */
  floating: { shadowColor: '#0B1230', shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  /** Barra de pestañas. */
  bar: { shadowColor: '#0B1230', shadowOpacity: 0.1, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  /** Hojas, diálogos y marco web. */
  sheet: { shadowColor: '#0B1230', shadowOpacity: 0.16, shadowRadius: 28, shadowOffset: { width: 0, height: 12 }, elevation: 8 },
} as const

/** Capa 3: medidas por componente. */
export const component = {
  button: { heightMd: 48, heightLg: 52, paddingX: 20, iconSize: 18, gap: space.sm, opacidadDeshabilitado: 0.5 },
  field: { minHeight: 52, paddingX: 16, marginBottom: 18, borderWidth: 1, borderWidthActive: 1.5 },
  listRow: { minHeight: 56 },
  tabBar: { height: 68, fab: 52, fabIcon: 26, icon: 22, padding: 6, inset: 16 },
  /** Espacio inferior para que el contenido no quede bajo la tab bar flotante. */
  screen: { tabBarClearance: 112 },
  segmented: { minHeight: 48, padding: 4, gap: 4 },
  // Chip: 40 visibles + 4 + 4 de hitSlop = 48 en nativo; en web hitSlop no existe y mide 48 reales.
  chip: { minHeight: 40, minHeightWeb: 48, paddingX: 14, gap: 8 },
  iconButton: { size: 48, icon: 20 },
  iconBadge: { size: 40 },
  avatar: { size: 96 },
  progress: { height: 8 },
  swatch: { size: 28, check: 16 },
  categoriaCelda: { minHeight: 84 },
  hero: { minHeight: 176, padding: 24, spacerBottom: 72, haloLarge: 220, haloSmall: 140 },
  vacio: { minHeight: 360, minHeightCompacto: 320 },
  /** Botón de acción flotante (círculo). */
  fab: { size: 52, icon: 26, pressed: 0.97 },
  /** Hoja inferior: asa de arrastre, altura máxima y fracción del alto que hay que arrastrar para cerrar. */
  sheet: { handleWidth: 36, handleHeight: 4, maxHeightRatio: 0.9, umbralCierre: 0.3 },
  /** Aviso con acción (Snackbar): sobre la tab bar flotante. */
  snackbar: { minHeight: 48, maxWidth: 560, aboveTabBar: 12 },
  /** Fila deslizable: ancho de la acción revelada. */
  deslizable: { accion: 88, icon: 22 },
  /** Campo de monto. */
  monto: { minHeight: 52 },
  /** Selector de fecha. */
  fecha: { minHeight: 52 },
} as const

/** Tema resuelto que consume la UI. */
export interface Theme {
  mode: 'light' | 'dark'
  colors: {
    brand: typeof brand
    accent: typeof accent
    /** Superficies: fondo, tarjeta, capa elevada y velo de modales. */
    bg: string
    surface: string
    surface2: string
    overlay: string
    border: string
    /** Texto. */
    text: string
    textMuted: string
    /** Enlaces y texto de acción sobre surface (AA). */
    link: string
    /** Alias de `link`, conservado por compatibilidad. */
    actionText: string
    /** Acción. `primary` es botón y FAB; `onPrimary` el contenido sobre él. */
    primary: string
    primaryPressed: string
    onPrimary: string
    secondary: string
    onSecondary: string
    /** Anillo de foco de inputs. */
    focus: string
    /** Fondo suave de marca: chips seleccionados, íconos activos. */
    brandSoft: string
    /** Texto sobre brandSoft (chip seleccionado): AA en ambos modos. */
    brandSoftText: string
    /** Placeholder de inputs: ≥4,5:1 sobre surface. */
    placeholder: string
    /** Fondo y texto de mensajes de error de formulario. */
    dangerSoft: string
    dangerText: string
    /** Glass: solo tab bar, modales y tarjeta de saldo. */
    glassFill: string
    glassBorder: string
    /** Fondo exterior en web, alrededor de la columna móvil, y su halo de marca. */
    backdrop: string
    backdropGlow: string
    /** Color semántico financiero del modo activo. Fijo: ignora el color dinámico. */
    financial: typeof financialLight | typeof financialDark
  }
  radius: typeof radius
  space: typeof space
  layout: typeof layout
  typography: typeof typography
  shadow: typeof shadow
  motion: typeof motion
  component: typeof component
}

export const lightTheme: Theme = {
  mode: 'light',
  colors: {
    brand,
    accent,
    bg: neutrosClaro.bg,
    surface: neutrosClaro.surface,
    // Capa tonal entre bg y borde; en claro no hay surface2 propio en la paleta.
    surface2: primario[50],
    overlay: 'rgba(9,12,20,0.55)',
    border: neutrosClaro.line,
    text: neutrosClaro.text,
    textMuted: neutrosClaro.muted,
    link: primario[600],
    actionText: primario[600],
    primary: primario[600],
    primaryPressed: primario[700],
    onPrimary: blanco,
    secondary: neutrosClaro.surface,
    onSecondary: neutrosClaro.text,
    focus: primario[600],
    brandSoft: primario[100],
    brandSoftText: primario[900],
    placeholder: neutrosClaro.muted,
    dangerSoft: '#FEF2F2',
    dangerText: '#B91C1C',
    glassFill: 'rgba(255,255,255,0.72)',
    glassBorder: 'rgba(15,20,32,0.06)',
    backdrop: '#E9ECF3',
    backdropGlow: 'rgba(42,75,224,0.10)',
    financial: financialLight,
  },
  radius,
  space,
  layout,
  typography,
  shadow,
  motion,
  component,
}

export const darkTheme: Theme = {
  mode: 'dark',
  colors: {
    brand,
    accent,
    bg: neutrosOscuro.bg,
    surface: neutrosOscuro.surface,
    surface2: neutrosOscuro.surface2,
    overlay: 'rgba(0,0,0,0.65)',
    border: neutrosOscuro.line,
    text: neutrosOscuro.text,
    textMuted: neutrosOscuro.muted,
    link: primario[400],
    actionText: primario[400],
    primary: primario[500],
    primaryPressed: primario[600],
    onPrimary: blanco,
    secondary: neutrosOscuro.surface2,
    onSecondary: neutrosOscuro.text,
    focus: primario[400],
    brandSoft: primario[950],
    brandSoftText: primario[300],
    placeholder: neutrosOscuro.muted,
    dangerSoft: 'rgba(248,113,113,0.12)',
    dangerText: financieroOscuro.expense,
    glassFill: 'rgba(19,26,40,0.72)',
    glassBorder: 'rgba(255,255,255,0.08)',
    backdrop: '#05070C',
    backdropGlow: 'rgba(58,98,245,0.18)',
    financial: financialDark,
  },
  radius,
  space,
  layout,
  typography,
  shadow,
  motion,
  component,
}
