import { createContext, useContext } from 'react'
import type { AccessibilityActionEvent, AccessibilityActionInfo } from 'react-native'

/**
 * Acciones de accesibilidad que `FilaDeslizable` ofrece a la fila que contiene
 * (`ListRow`). Las acciones deben vivir en el elemento accesible (el botón de la
 * fila), no en el contenedor, y este contexto las lleva hasta allí sin que
 * quien usa la fila tenga que pasarlas a mano.
 */
export interface AccionesDeslizables {
  accessibilityActions: AccessibilityActionInfo[]
  onAccessibilityAction: (evento: AccessibilityActionEvent) => void
}

export const AccionesDeslizablesContext = createContext<AccionesDeslizables | null>(null)

export function useAccionesDeslizables(): AccionesDeslizables | null {
  return useContext(AccionesDeslizablesContext)
}
