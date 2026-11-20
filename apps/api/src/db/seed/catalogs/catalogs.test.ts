import { describe, expect, it } from 'vitest'
import { INITIAL_SETTINGS, TRANSPARENCY_SECTIONS } from './index.js'

describe('catálogos de fase 2', () => {
  it('define exactamente las diez secciones de Transparencia', () => {
    expect(TRANSPARENCY_SECTIONS).toHaveLength(10)
    expect(new Set(TRANSPARENCY_SECTIONS.map((section) => section.code)).size).toBe(10)
    expect(new Set(TRANSPARENCY_SECTIONS.map((section) => section.position)).size).toBe(10)
  })

  it('marca la sección tributaria como no aplicable con justificación', () => {
    const section = TRANSPARENCY_SECTIONS.find((item) => item.code === 'tributaria')

    expect(section?.notApplicable).toBe(true)
    expect(section?.justification?.length).toBeGreaterThan(0)
  })

  it('define claves de configuración únicas', () => {
    expect(new Set(INITIAL_SETTINGS.map((setting) => setting.key)).size).toBe(
      INITIAL_SETTINGS.length,
    )
  })
})
