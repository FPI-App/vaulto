import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'

import { cargarPreferencias, leerPreferencias } from './preferencias'

/**
 * Hápticos semánticos. Único punto de contacto con expo-haptics: las pantallas
 * y componentes llaman a `haptics.*`. Nunca lanza y respeta la preferencia
 * «Vibración». En web no hace nada.
 */

/** Se puede vibrar en este dispositivo (la preferencia se consulta aparte). */
export function hapticosDisponibles(): boolean {
  return Platform.OS === 'android' || Platform.OS === 'ios'
}

function ejecutar(android: Haptics.AndroidHaptics, ios: () => Promise<void>) {
  if (!hapticosDisponibles()) return
  // Hasta leer el almacenamiento rige el valor por defecto; se dispara la carga por si nadie la inició.
  void cargarPreferencias()
  if (!leerPreferencias().vibracion) return
  try {
    const pendiente = Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(android) : ios()
    Promise.resolve(pendiente).catch(() => undefined)
  } catch {
    // Un háptico fallido nunca debe romper la interacción.
  }
}

export const haptics = {
  /** Registro confirmado: guardar movimiento, cuenta, categoría, deuda o abono. */
  confirmar: () => ejecutar(Haptics.AndroidHaptics.Confirm, () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** Error de validación o de guardado. */
  error: () => ejecutar(Haptics.AndroidHaptics.Reject, () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
  /** Deshacer, eliminar o archivar. */
  deshacer: () => ejecutar(Haptics.AndroidHaptics.Context_Click, () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Cruzar un umbral al deslizar. */
  umbral: () => ejecutar(Haptics.AndroidHaptics.Segment_Tick, () => Haptics.selectionAsync()),
  /** Cambio de pestaña, segmento o chip. */
  seleccion: () => ejecutar(Haptics.AndroidHaptics.Segment_Tick, () => Haptics.selectionAsync()),
  /** Pulsación larga. */
  pulsacionLarga: () => ejecutar(Haptics.AndroidHaptics.Long_Press, () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** Interruptor encendido o apagado. */
  interruptor: (encendido: boolean) =>
    ejecutar(encendido ? Haptics.AndroidHaptics.Toggle_On : Haptics.AndroidHaptics.Toggle_Off, () => Haptics.selectionAsync()),
}
