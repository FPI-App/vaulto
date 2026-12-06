import { useNavigation } from 'expo-router'
import { useCallback, useEffect, useRef } from 'react'

import { confirmar } from '@/components/DialogoConfirmacion'

// @react-navigation no es dependencia directa: se tipa solo lo que se usa.
interface NavegacionDescarte {
  addListener: (tipo: 'beforeRemove', cb: (e: { data: { action: unknown }; preventDefault: () => void }) => void) => () => void
  dispatch: (accion: unknown) => void
}

/**
 * Pide confirmación antes de salir de una pantalla con cambios sin guardar.
 * Intercepta `beforeRemove` de React Navigation: lo disparan la X, el botón
 * atrás, el gesto atrás de Android y el cierre del modal. Sin cambios cierra directo.
 *
 * - `marcarCambios(true|false)`: el formulario avisa si hay cambios (use `onCambios`).
 * - `marcarGuardado()`: llámelo justo ANTES de navegar tras guardar con éxito, para
 *   que guardar nunca dispare la confirmación.
 *
 * Limitación: si el gesto «atrás predictivo» de Android 14+ no se puede detener
 * con `preventDefault`, la pantalla se cierra tras la animación; se verifica en dispositivo.
 */
export function useConfirmarDescarte() {
  const navigation = useNavigation() as unknown as NavegacionDescarte
  const sucio = useRef(false)
  const guardado = useRef(false)

  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e) => {
        if (guardado.current || !sucio.current) return
        e.preventDefault()
        confirmar({
          titulo: '¿Descartar cambios?',
          mensaje: 'Si sales ahora, perderás lo que escribiste.',
          etiquetaConfirmar: 'Descartar',
          etiquetaCancelar: 'Seguir editando',
          destructivo: true,
          alConfirmar: () => {
            guardado.current = true
            navigation.dispatch(e.data.action)
          },
        })
      }),
    [navigation],
  )

  const marcarCambios = useCallback((hay: boolean) => {
    sucio.current = hay
  }, [])
  const marcarGuardado = useCallback(() => {
    guardado.current = true
  }, [])
  return { marcarCambios, marcarGuardado }
}
