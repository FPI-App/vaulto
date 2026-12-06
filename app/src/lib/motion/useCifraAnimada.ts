import { useEffect, useRef, useState } from 'react'
import { runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

import { FOTOGRAMAS_CIFRA, fotogramasCifra } from './config'
import { useMotionPreference } from './useMotionPreference'

/**
 * Anima una cifra del valor anterior al nuevo. El progreso corre en el hilo de
 * UI (`withTiming`); solo el cambio de fotograma (≤ 14 por conteo) pasa por JS
 * para formatear con `formatear`, que usa `Intl` y no es un worklet.
 *
 * - Sin `activo`, o en el primer render, devuelve `final` sin animar.
 * - Con reducción no cuenta: cambia directo con un fundido corto.
 * - Es interrumpible: si llega otro valor, parte de la cifra visible.
 * - Accesibilidad: quien lo use debe etiquetar con `final`, no con `texto`.
 */
export function useCifraAnimada(valor: number | null, formatear: (n: number) => string, final: string, activo: boolean) {
  const { reducir, timing } = useMotionPreference()
  const progreso = useSharedValue(1)
  const opacidad = useSharedValue(1)
  const primera = useRef(true)
  const [visto, setVisto] = useState(valor)
  const [valores, setValores] = useState<number[] | null>(null)
  const [indice, setIndice] = useState(0)

  // Ajuste de estado durante el render (patrón recomendado por React): al cambiar el valor se
  // prepara el conteo antes de pintar, así nunca se ve un fotograma con el valor final suelto.
  if (valor !== visto) {
    setVisto(valor)
    if (!activo || valor === null || reducir) {
      setValores(null)
    } else {
      const visible = valores && indice < valores.length ? valores[indice]! : (visto ?? 0)
      setValores(fotogramasCifra(visible, valor))
      setIndice(0)
    }
  }

  useEffect(() => {
    if (!valores) return
    progreso.set(0)
    progreso.set(withTiming(1, timing('lenta')))
    // Solo cuando arranca un conteo nuevo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valores])

  useEffect(() => {
    if (primera.current) {
      primera.current = false
      return
    }
    if (!activo || !reducir) return
    opacidad.set(0.35)
    opacidad.set(withTiming(1, timing('base')))
    // Con reducción el valor cambia directo; el fundido corto lo hace perceptible.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor])

  useAnimatedReaction(
    () => Math.round(progreso.get() * (FOTOGRAMAS_CIFRA - 1)),
    (actual, previo) => {
      if (actual !== previo) runOnJS(setIndice)(actual)
    },
  )

  const estiloFundido = useAnimatedStyle(() => ({ opacity: opacidad.get() }))

  const enConteo = valores !== null && indice < valores.length
  const texto = enConteo ? formatear(valores[indice]!) : final
  return { texto, estiloFundido }
}
