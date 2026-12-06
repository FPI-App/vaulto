import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans'
import { SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk'

import { fonts } from './primitivos'

/** Archivos de Plus Jakarta Sans y Space Grotesk por peso para `useFonts`. En web se usa `fontSources.web.ts` (woff2). */
export const fontSources = {
  [fonts.regular]: PlusJakartaSans_400Regular,
  [fonts.medium]: PlusJakartaSans_500Medium,
  [fonts.semibold]: PlusJakartaSans_600SemiBold,
  [fonts.bold]: PlusJakartaSans_700Bold,
  [fonts.displayMedium]: SpaceGrotesk_500Medium,
  [fonts.displaySemibold]: SpaceGrotesk_600SemiBold,
  [fonts.displayBold]: SpaceGrotesk_700Bold,
}
