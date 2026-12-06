import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'

import { usePreferencias } from '@/lib/preferencias'

import { aplicarColorDinamico, colorDinamicoDisponible } from './dinamico'
import { darkTheme, lightTheme, type Theme } from './tokens'

const ThemeContext = createContext<Theme | null>(null)

/**
 * Provee el tema resuelto (claro/oscuro) según el esquema del sistema. Con la
 * preferencia «color dinámico» y Android 12+, las superficies y acentos
 * neutros toman los colores del sistema; el color financiero nunca cambia.
 * El modo oscuro de Vaulto es azul-tinta, no negro puro (ver docs/marca/).
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme()
  const { colorDinamico } = usePreferencias()
  const dinamico = colorDinamico && colorDinamicoDisponible()
  const theme = useMemo<Theme>(() => {
    const base = scheme === 'dark' ? darkTheme : lightTheme
    return dinamico ? aplicarColorDinamico(base) : base
  }, [scheme, dinamico])

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
}

/** Hook para consumir el tema activo. Lanza si se usa fuera del ThemeProvider. */
export function useTheme(): Theme {
  const theme = useContext(ThemeContext)
  if (!theme) {
    throw new Error('useTheme debe usarse dentro de <ThemeProvider>')
  }
  return theme
}
