import { describe, expect, it } from 'vitest'

import { holguraTabBar } from './holguraTabBar'

describe('holguraTabBar', () => {
  it('usa la holgura base cuando el inset es menor o igual al mínimo', () => {
    expect(holguraTabBar(112, 0, 16)).toBe(112)
    expect(holguraTabBar(112, 16, 16)).toBe(112)
  })

  it('suma lo que la barra del sistema excede el mínimo', () => {
    // Navegación por gestos (~24 dp) y por botones (~48 dp).
    expect(holguraTabBar(112, 24, 16)).toBe(120)
    expect(holguraTabBar(112, 48, 16)).toBe(144)
  })
})
