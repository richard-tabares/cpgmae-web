// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrastRatio, parseContrastCsv } from './contrast'

const csv = readFileSync(
  new URL('../../../../../.specs/fase-0/T0.3-identidad/contrastes.csv', import.meta.url),
  'utf8',
)
const rows = parseContrastCsv(csv)

describe('contrastes de identidad', () => {
  it('parsea todos los pares documentados', () => {
    expect(rows.length).toBeGreaterThanOrEqual(30)
  })

  for (const row of rows) {
    it(`${row.id} cumple el umbral declarado`, () => {
      const computed = contrastRatio(row.foregroundHex, row.backgroundHex)
      expect(computed).toBeCloseTo(row.ratio, 1)

      if (row.result.startsWith('cumple 4.5:1')) {
        expect(computed).toBeGreaterThanOrEqual(4.5)
      }
      if (row.result.startsWith('cumple 3:1')) {
        expect(computed).toBeGreaterThanOrEqual(3)
      }
    })
  }
})
