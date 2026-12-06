import { Platform, PlatformColor } from 'react-native'

import type { Theme } from './tokens'

/** Material You llegó en Android 12 (API 31). */
export const API_COLOR_DINAMICO = 31

/** `true` solo en Android 12+. En web, iOS y Android anteriores no hay color dinámico. */
export function colorDinamicoDisponible(): boolean {
  return Platform.OS === 'android' && Number(Platform.Version) >= API_COLOR_DINAMICO
}

// PlatformColor devuelve un valor opaco que RN resuelve en nativo. El Theme lo
// tipa como string porque solo se pasa a estilos; nada lo parsea como hex
// (`withAlpha` lo deja intacto).
function sistema(nombre: string): string {
  return PlatformColor(`@android:color/${nombre}`) as unknown as string
}

/**
 * Aplica el color dinámico del sistema SOLO a superficies y acentos neutros.
 * El primario de marca (botones, tarjeta de saldo) sigue fijo (ADR 0002, punto 3).
 * El color financiero (ingreso, gasto, deuda, alerta, éxito), el texto y los
 * estados de error nunca cambian. El contraste AA solo se garantiza para el
 * tema por defecto; con color dinámico depende de los colores del sistema.
 */
export function aplicarColorDinamico(tema: Theme): Theme {
  if (!colorDinamicoDisponible()) return tema
  const oscuro = tema.mode === 'dark'
  const primario = sistema(oscuro ? 'system_accent1_200' : 'system_accent1_600')
  const suave = sistema(oscuro ? 'system_accent1_800' : 'system_accent1_100')
  const textoSuave = sistema(oscuro ? 'system_accent1_100' : 'system_accent1_800')
  const bg = sistema(oscuro ? 'system_neutral1_900' : 'system_neutral1_50')
  const surface = sistema(oscuro ? 'system_neutral1_800' : 'system_neutral1_0')
  const surface2 = sistema(oscuro ? 'system_neutral1_700' : 'system_neutral1_100')
  const borde = sistema(oscuro ? 'system_neutral1_600' : 'system_neutral1_200')
  return {
    ...tema,
    colors: {
      ...tema.colors,
      bg,
      surface,
      surface2,
      border: borde,
      actionText: primario,
      link: primario,
      secondary: surface2,
      onSecondary: tema.colors.text,
      focus: primario,
      brandSoft: suave,
      brandSoftText: textoSuave,
    },
  }
}
