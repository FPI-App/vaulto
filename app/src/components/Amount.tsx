import { formatCOP } from '@vaulto/shared'
import { useState } from 'react'
import { Platform, type TextProps } from 'react-native'
import Animated from 'react-native-reanimated'

import { useCifraAnimada } from '@/lib/motion/useCifraAnimada'
import { useTheme } from '@/theme'

import { Text, type TextTone, type TextVariant } from './Text'

const AnimatedText = Animated.createAnimatedComponent(Text)

export type AmountKind = 'income' | 'expense' | 'transfer' | 'debt' | 'neutral'

const TONE: Record<AmountKind, TextTone> = {
  income: 'income',
  expense: 'expense',
  debt: 'debt',
  transfer: 'default',
  neutral: 'default',
}

/**
 * Monto en COP con dígitos tabulares. Ingreso y egreso llevan signo explícito
 * además del color: el color nunca va solo (§4.3, daltonismo).
 *
 * Con `animado`, un cambio de valor cuenta del anterior al nuevo (con reducción
 * de movimiento, cambia directo con un fundido). El lector de pantalla recibe
 * siempre el valor final, nunca los intermedios.
 */
export function Amount({
  value,
  currency = 'COP',
  kind = 'neutral',
  variant = 'bodyLg',
  tone,
  animado = false,
  ...props
}: Omit<TextProps, 'children'> & {
  value: string | number
  /** ISO 4217. COP sin decimales; otras monedas con 2 (ver formatCOP). */
  currency?: string
  kind?: AmountKind
  variant?: TextVariant
  tone?: TextTone
  /** Cuenta de la cifra anterior a la nueva al cambiar `value`. */
  animado?: boolean
}) {
  const n = typeof value === 'number' ? value : Number.parseFloat(value)
  const sign = kind === 'income' ? '+ ' : kind === 'expense' ? '− ' : ''
  const textoFinal = sign + formatCOP(Number.isFinite(n) && sign ? Math.abs(n) : value, currency)
  const theme = useTheme()
  const { texto: text, estiloFundido } = useCifraAnimada(
    Number.isFinite(n) ? (sign ? Math.abs(n) : n) : null,
    (v) => sign + formatCOP(v, currency),
    textoFinal,
    animado,
  )
  const [width, setWidth] = useState(0)
  // En web `adjustsFontSizeToFit` no existe: se estima el ancho del texto
  // (dígitos tabulares de Space Grotesk ≈ 0,62 em) y se reduce la fuente para que quepa.
  // Las cifras van en Space Grotesk: bold en las variantes grandes, semibold en el resto.
  const familia =
    variant === 'hero' || variant === 'display' ? theme.typography.fonts.displayBold : theme.typography.fonts.displaySemibold
  const fitOnWeb = Platform.OS === 'web' && props.adjustsFontSizeToFit
  const base = (props.style as { fontSize?: number } | undefined)?.fontSize ?? theme.typography.scale[variant].fontSize
  const fitted = fitOnWeb && width > 0 ? Math.min(base, width / (text.length * 0.62)) : base
  const fitStyle = fitOnWeb && fitted < base ? { fontSize: fitted, lineHeight: Math.round(fitted * 1.2) } : null
  const Componente = (animado ? AnimatedText : Text) as typeof Text
  return (
    <Componente
      variant={variant}
      tone={tone ?? TONE[kind]}
      tabular
      numberOfLines={1}
      accessibilityLabel={animado ? textoFinal : undefined}
      {...props}
      onLayout={(e) => {
        if (fitOnWeb) setWidth(e.nativeEvent.layout.width)
        props.onLayout?.(e)
      }}
      style={[{ fontFamily: familia }, props.style, fitStyle, (animado ? estiloFundido : null) as never]}
    >
      {text}
    </Componente>
  )
}
