import { describe, expect, it } from 'vitest'

import {
  arrastreConResistencia,
  avisoDebeDescartarse,
  cruzoUmbral,
  hojaCruzoUmbral,
  hojaDebeCerrar,
  ladoAlSoltar,
  RESISTENCIA,
  umbralDe,
  VELOCIDAD_ARMAR,
  VELOCIDAD_CERRAR_HOJA,
} from './umbralDeslizable'

describe('umbral de FilaDeslizable', () => {
  it('el umbral es el 60 % del ancho de la acción', () => expect(umbralDe(100)).toBe(60))
  it('cruza solo hacia el lado que tiene acción', () => {
    expect(cruzoUmbral(-59, 100, 0)).toBeNull()
    expect(cruzoUmbral(-60, 100, 0)).toBe('izquierda')
    expect(cruzoUmbral(80, 100, 0)).toBeNull()
    expect(cruzoUmbral(70, 0, 100)).toBe('derecha')
    expect(cruzoUmbral(0, 100, 100)).toBeNull()
  })
  it('resistencia: lineal hasta el ancho y amortiguada después, con signo', () => {
    expect(arrastreConResistencia(-50, 100, 0)).toBe(-50)
    expect(arrastreConResistencia(-200, 100, 0)).toBe(-(100 + 100 * RESISTENCIA))
    expect(arrastreConResistencia(40, 0, 100)).toBe(40)
    expect(arrastreConResistencia(150, 0, 100)).toBe(100 + 50 * RESISTENCIA)
    expect(arrastreConResistencia(30, 100, 0)).toBe(30 * RESISTENCIA)
  })
  it('al soltar: umbral cruzado ejecuta; si no, vuelve a reposo', () => {
    expect(ladoAlSoltar(-70, 0, 100, 0)).toBe('izquierda')
    expect(ladoAlSoltar(-30, 0, 100, 0)).toBeNull()
  })
  it('un lanzamiento rápido con recorrido mínimo también ejecuta', () => {
    expect(ladoAlSoltar(-35, -VELOCIDAD_ARMAR, 100, 0)).toBe('izquierda')
    expect(ladoAlSoltar(-10, -VELOCIDAD_ARMAR, 100, 0)).toBeNull()
    expect(ladoAlSoltar(-35, VELOCIDAD_ARMAR, 100, 0)).toBeNull()
  })
})

describe('umbral de BottomSheet', () => {
  it('cruza al arrastrar la fracción del alto', () => {
    expect(hojaCruzoUmbral(89, 300, 0.3)).toBe(false)
    expect(hojaCruzoUmbral(90, 300, 0.3)).toBe(true)
    expect(hojaCruzoUmbral(10, 0, 0.3)).toBe(false)
  })
  it('al soltar: cierra por distancia o por lanzamiento hacia abajo', () => {
    expect(hojaDebeCerrar(120, 0, 300, 0.3)).toBe(true)
    expect(hojaDebeCerrar(40, 0, 300, 0.3)).toBe(false)
    expect(hojaDebeCerrar(40, VELOCIDAD_CERRAR_HOJA, 300, 0.3)).toBe(true)
    expect(hojaDebeCerrar(-5, VELOCIDAD_CERRAR_HOJA, 300, 0.3)).toBe(false)
  })
})

describe('descarte de aviso por deslizamiento', () => {
  it('descarta por distancia o por lanzamiento lateral, hacia cualquier lado', () => {
    expect(avisoDebeDescartarse(150, 0, 360)).toBe(true)
    expect(avisoDebeDescartarse(-150, 0, 360)).toBe(true)
    expect(avisoDebeDescartarse(100, 0, 360)).toBe(false)
    expect(avisoDebeDescartarse(20, -VELOCIDAD_ARMAR, 360)).toBe(true)
  })
})
