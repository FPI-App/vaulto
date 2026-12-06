// Capa 1 de los tokens v2: primitivos. Valores crudos de la dirección C · Pulso
// (docs/decisiones/0002-diseno-fase-d.md). La UI no los consume directo: pasa
// por los semánticos de `tokens.ts`. Excepción: la paleta financiera.

/** Primario «Pulso»: azul eléctrico con escala tonal 50–950. */
export const primario = {
  50: '#EEF3FF',
  100: '#DCE6FF',
  200: '#B9CCFF',
  300: '#A9BDFF',
  400: '#7C9BFF',
  500: '#3A62F5',
  600: '#2A4BE0',
  700: '#2139B8',
  800: '#1D3194',
  900: '#1B2C75',
  950: '#121B47',
} as const

/** Ámbar luz. Acento muy escaso (destello en logo, hito de meta). */
export const acento = {
  500: '#F59E0B',
} as const

/** Neutros del modo claro. */
export const neutrosClaro = {
  bg: '#F7F8FB',
  surface: '#FFFFFF',
  text: '#0F1420',
  muted: '#535C6B',
  line: '#E3E7EF',
} as const

/** Neutros del modo oscuro (azul-tinta, no negro puro). */
export const neutrosOscuro = {
  bg: '#090C14',
  surface: '#131A28',
  surface2: '#1C2433',
  text: '#ECEFF5',
  muted: '#A3ADBD',
  line: '#283247',
} as const

/**
 * Color financiero. FIJO: no cambia con el tema ni con el color dinámico.
 * Siempre acompañar de icono y/o signo (+/−), nunca solo color (daltonismo).
 * Deuda en violeta, NO rojo. Alertas en ámbar.
 */
export const financieroClaro = {
  income: '#15803D',
  expense: '#DC2626',
  debt: '#7C3AED',
  warning: '#B45309',
  success: '#0E7490',
} as const

export const financieroOscuro = {
  income: '#4ADE80',
  expense: '#F87171',
  debt: '#A78BFA',
  warning: '#FBBF24',
  success: '#22D3EE',
} as const

export const blanco = '#FFFFFF'

/** Radios de esquina. `full` es el botón píldora. */
export const radius = {
  xs: 10,
  sm: 16,
  md: 22,
  lg: 30,
  full: 999,
} as const

/** Escala de espaciado, base 4. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
} as const

/**
 * Familias tipográficas. Una familia por peso: Android no sintetiza pesos de
 * fuentes cargadas, así que el peso va en el nombre y no en fontWeight.
 * Texto: Plus Jakarta Sans. Cifras y display: Space Grotesk.
 */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  displayMedium: 'SpaceGrotesk_500Medium',
  displaySemibold: 'SpaceGrotesk_600SemiBold',
  displayBold: 'SpaceGrotesk_700Bold',
} as const
