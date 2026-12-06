import jakarta400 from '@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2'
import jakarta500 from '@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2'
import jakarta600 from '@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-600-normal.woff2'
import jakarta700 from '@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff2'
import grotesk500 from '@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff2'
import grotesk600 from '@fontsource/space-grotesk/files/space-grotesk-latin-600-normal.woff2'
import grotesk700 from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2'

import { fonts } from './primitivos'

// En web los TTF de @expo-google-fonts pesan mucho más; el subconjunto latino
// en woff2 de @fontsource cubre el español (tildes, ñ, ¿¡) con una fracción.
export const fontSources = {
  [fonts.regular]: jakarta400,
  [fonts.medium]: jakarta500,
  [fonts.semibold]: jakarta600,
  [fonts.bold]: jakarta700,
  [fonts.displayMedium]: grotesk500,
  [fonts.displaySemibold]: grotesk600,
  [fonts.displayBold]: grotesk700,
}
