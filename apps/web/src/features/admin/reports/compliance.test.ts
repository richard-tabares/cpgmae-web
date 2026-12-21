import type { TransparencySection } from '@cpgmae/contracts/mission'
import { describe, expect, it } from 'vitest'
import { summarizeTransparency } from './compliance'

function section(overrides: Partial<TransparencySection>): TransparencySection {
  return {
    id: '123e4567-e89b-42d3-a456-426614174000',
    code: 'info-entidad',
    name: 'Información de la entidad',
    description: null,
    position: 1,
    isMandatory: true,
    legalBasis: null,
    notApplicable: false,
    justification: null,
    itemCount: 0,
    recentItems: [],
    subsections: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('summarizeTransparency', () => {
  it('calcula cobertura, vacías y no aplica con justificación', () => {
    const summary = summarizeTransparency([
      section({ id: crypto.randomUUID(), code: 'con-items', itemCount: 4 }),
      section({ id: crypto.randomUUID(), code: 'vacia' }),
      section({
        id: crypto.randomUUID(),
        code: 'no-aplica',
        notApplicable: true,
        justification: 'No aplica para la entidad.',
      }),
    ])

    expect(summary).toEqual({
      total: 3,
      covered: 2,
      empty: 1,
      notApplicable: 1,
      missingJustification: 0,
      percent: 67,
    })
  })

  it('penaliza una sección no aplica sin justificación', () => {
    const summary = summarizeTransparency([
      section({
        id: crypto.randomUUID(),
        code: 'no-aplica',
        notApplicable: true,
        justification: '  ',
      }),
    ])

    expect(summary.covered).toBe(0)
    expect(summary.missingJustification).toBe(1)
    expect(summary.percent).toBe(0)
  })
})
