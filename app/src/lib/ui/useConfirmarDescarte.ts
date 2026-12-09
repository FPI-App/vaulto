import { usePreventRemove } from 'expo-router'
import { useCallback, useState } from 'react'

import { confirmar } from '@/components/DialogoConfirmacion'

/**
 * Pide confirmación antes de salir de una pantalla con cambios sin guardar.
 * Usa `usePreventRemove` de expo-router: bloquea la X, el botón atrás, el gesto
 * atrás de Android y el cierre del modal. Sin cambios cierra directo.
 *
 * El React Navigation que trae expo-router 58 ya no emite `beforeRemove`: una
 * escucha a ese evento nunca se dispara y el formulario se cerraba sin preguntar
 * (visto en el S20 FE con el APK 0.2.0-pre.2).
 *
 * - `marcarCambios(true|false)`: el formulario avisa si hay cambios (use `onCambios`).
 * - `marcarGuardado()`: llámelo justo ANTES de navegar tras guardar con éxito, para
 *   que guardar nunca dispare la confirmación. Desactiva el bloqueo en el acto.
 */
export function useConfirmarDescarte() {
  const [sucio, setSucio] = useState(false)
  const [guardado, setGuardado] = useState(false)

  const desactivar = usePreventRemove(sucio && !guardado, ({ repeat }) => {
    confirmar({
      titulo: '¿Descartar cambios?',
      mensaje: 'Si sales ahora, perderás lo que escribiste.',
      etiquetaConfirmar: 'Descartar',
      etiquetaCancelar: 'Seguir editando',
      destructivo: true,
      alConfirmar: () => {
        setGuardado(true)
        repeat()
      },
    })
  })

  const marcarCambios = useCallback((hay: boolean) => {
    setSucio(hay)
  }, [])
  const marcarGuardado = useCallback(() => {
    // `desactivar` es síncrono: la navegación que sigue ya no queda bloqueada.
    desactivar()
    setGuardado(true)
  }, [desactivar])
  return { marcarCambios, marcarGuardado }
}
