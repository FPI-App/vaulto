import AsyncStorage from '@react-native-async-storage/async-storage'
import { useCallback, useEffect, useSyncExternalStore } from 'react'

/**
 * Preferencias de la app, locales al dispositivo (no se sincronizan).
 * Para añadir una: agrégala a `Preferencias` y a `PREFERENCIAS_POR_DEFECTO`.
 */
export interface Preferencias {
  /** Color dinámico del sistema (Material You, Android 12+). */
  colorDinamico: boolean
  /** Hápticos semánticos (#62). */
  vibracion: boolean
  /** Solo fundidos: sin desplazamiento, escala ni rebote (#61). Se suma a «reducir movimiento» del sistema. */
  reducirAnimaciones: boolean
}

export const PREFERENCIAS_POR_DEFECTO: Preferencias = {
  colorDinamico: false,
  vibracion: true,
  reducirAnimaciones: false,
}

export const CLAVE_PREFERENCIAS = 'vaulto.preferencias.v1'

/** Mezcla lo guardado con los valores por defecto; ignora claves o tipos desconocidos. */
export function normalizarPreferencias(crudo: unknown): Preferencias {
  const resultado: Preferencias = { ...PREFERENCIAS_POR_DEFECTO }
  if (typeof crudo !== 'object' || crudo === null) return resultado
  const origen = crudo as Record<string, unknown>
  for (const clave of Object.keys(PREFERENCIAS_POR_DEFECTO) as (keyof Preferencias)[]) {
    const valor = origen[clave]
    if (typeof valor === typeof PREFERENCIAS_POR_DEFECTO[clave]) {
      Object.assign(resultado, { [clave]: valor })
    }
  }
  return resultado
}

type Oyente = () => void

let estado: Preferencias = PREFERENCIAS_POR_DEFECTO
let cargada = false
let cargando: Promise<void> | null = null
let cambiosPendientes: Partial<Preferencias> = {}
const oyentes = new Set<Oyente>()

function emitir() {
  oyentes.forEach((o) => o())
}

/** Lee el almacenamiento una sola vez. Si falla, se queda con los valores por defecto. */
export function cargarPreferencias(): Promise<void> {
  if (cargada) return Promise.resolve()
  cargando ??= AsyncStorage.getItem(CLAVE_PREFERENCIAS)
    .then((texto) => {
      // Un cambio hecho antes de terminar la lectura prevalece sobre lo guardado.
      if (!cargada && texto) estado = { ...normalizarPreferencias(JSON.parse(texto)), ...cambiosPendientes }
    })
    .catch(() => undefined)
    .finally(() => {
      cargada = true
      emitir()
    })
  return cargando
}

/** Cambia una preferencia, notifica a los suscriptores y la persiste. */
export async function guardarPreferencia<K extends keyof Preferencias>(clave: K, valor: Preferencias[K]): Promise<void> {
  if (!cargada) cambiosPendientes = { ...cambiosPendientes, [clave]: valor }
  estado = { ...estado, [clave]: valor }
  emitir()
  try {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify(estado))
  } catch {
    // Sin persistencia el valor rige durante la sesión; no se interrumpe la UI.
  }
}

/** Lectura síncrona del estado actual, para código fuera de React (p. ej. hápticos). */
export function leerPreferencias(): Preferencias {
  return estado
}

function suscribir(oyente: Oyente) {
  oyentes.add(oyente)
  return () => {
    oyentes.delete(oyente)
  }
}

/** Todas las preferencias; arranca con los valores por defecto hasta leer el almacenamiento. */
export function usePreferencias(): Preferencias {
  const actual = useSyncExternalStore(suscribir, () => estado, () => PREFERENCIAS_POR_DEFECTO)
  useEffect(() => {
    void cargarPreferencias()
  }, [])
  return actual
}

/** Una preferencia y su setter. */
export function usePreferencia<K extends keyof Preferencias>(clave: K): [Preferencias[K], (valor: Preferencias[K]) => void] {
  const valor = usePreferencias()[clave]
  const cambiar = useCallback((nuevo: Preferencias[K]) => void guardarPreferencia(clave, nuevo), [clave])
  return [valor, cambiar]
}

/** Solo para pruebas: restablece el estado en memoria. */
export function reiniciarPreferenciasParaPruebas() {
  estado = PREFERENCIAS_POR_DEFECTO
  cargada = false
  cargando = null
  cambiosPendientes = {}
  oyentes.clear()
}
