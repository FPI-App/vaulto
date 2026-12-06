import * as Haptics from 'expo-haptics'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { haptics } from './haptics'

const plataforma = vi.hoisted(() => ({ OS: 'android' as string }))
const preferencia = vi.hoisted(() => ({ vibracion: true }))

vi.mock('react-native', () => ({ Platform: plataforma }))
vi.mock('./preferencias', () => ({
  cargarPreferencias: vi.fn(async () => undefined),
  leerPreferencias: () => preferencia,
}))
vi.mock('expo-haptics', () => ({
  AndroidHaptics: {
    Confirm: 'confirm',
    Reject: 'reject',
    Context_Click: 'context-click',
    Segment_Tick: 'segment-tick',
    Long_Press: 'long-press',
    Toggle_On: 'toggle-on',
    Toggle_Off: 'toggle-off',
  },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  performAndroidHapticsAsync: vi.fn(async () => undefined),
  notificationAsync: vi.fn(async () => undefined),
  impactAsync: vi.fn(async () => undefined),
  selectionAsync: vi.fn(async () => undefined),
}))

const mocks = Haptics as unknown as Record<string, ReturnType<typeof vi.fn>>

describe('haptics', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    plataforma.OS = 'android'
    preferencia.vibracion = true
  })

  it('usa los hápticos de Android según el significado', () => {
    haptics.confirmar()
    haptics.error()
    haptics.deshacer()
    haptics.umbral()
    haptics.seleccion()
    haptics.pulsacionLarga()
    haptics.interruptor(true)
    haptics.interruptor(false)
    expect(mocks.performAndroidHapticsAsync!.mock.calls.map((c) => c[0])).toEqual([
      'confirm',
      'reject',
      'context-click',
      'segment-tick',
      'segment-tick',
      'long-press',
      'toggle-on',
      'toggle-off',
    ])
    expect(mocks.notificationAsync).not.toHaveBeenCalled()
  })

  it('usa el equivalente en iOS', () => {
    plataforma.OS = 'ios'
    haptics.confirmar()
    haptics.error()
    haptics.deshacer()
    haptics.seleccion()
    haptics.pulsacionLarga()
    expect(mocks.notificationAsync!.mock.calls.map((c) => c[0])).toEqual(['success', 'error'])
    expect(mocks.impactAsync!.mock.calls.map((c) => c[0])).toEqual(['light', 'medium'])
    expect(mocks.selectionAsync).toHaveBeenCalledTimes(1)
    expect(mocks.performAndroidHapticsAsync).not.toHaveBeenCalled()
  })

  it('no hace nada en web', () => {
    plataforma.OS = 'web'
    haptics.confirmar()
    haptics.seleccion()
    for (const nombre of ['performAndroidHapticsAsync', 'notificationAsync', 'impactAsync', 'selectionAsync']) {
      expect(mocks[nombre]).not.toHaveBeenCalled()
    }
  })

  it('respeta la preferencia de vibración apagada', () => {
    preferencia.vibracion = false
    haptics.confirmar()
    haptics.interruptor(true)
    expect(mocks.performAndroidHapticsAsync).not.toHaveBeenCalled()
    plataforma.OS = 'ios'
    haptics.error()
    expect(mocks.notificationAsync).not.toHaveBeenCalled()
  })

  it('no lanza si la API falla de forma síncrona o asíncrona', async () => {
    mocks.performAndroidHapticsAsync!.mockImplementationOnce(() => {
      throw new Error('sin vibrador')
    })
    expect(() => haptics.confirmar()).not.toThrow()
    mocks.performAndroidHapticsAsync!.mockImplementationOnce(() => Promise.reject(new Error('fallo')))
    expect(() => haptics.error()).not.toThrow()
    await Promise.resolve()
  })
})
