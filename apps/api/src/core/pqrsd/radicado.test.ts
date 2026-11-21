import { describe, expect, it } from 'vitest'
import {
  CONSULT_CODE_ALPHABET,
  CONSULT_CODE_LENGTH,
  formatRadicado,
  generateConsultCode,
  normalizeConsultCode,
  normalizeRadicado,
  radicadoYear,
  safeConsultCodeEquals,
} from './radicado.js'

describe('radicado y código de consulta', () => {
  it('genera radicados consecutivos por año', () => {
    expect(formatRadicado(2026, 1)).toBe('PQRSD-2026-000001')
    expect(formatRadicado(2026, 123456)).toBe('PQRSD-2026-123456')
    expect(radicadoYear(new Date('2026-01-01T04:00:00.000Z'))).toBe(2025)
  })

  it('genera códigos de 16 caracteres sin ambigüedad', () => {
    const code = generateConsultCode()
    expect(code).toHaveLength(CONSULT_CODE_LENGTH)
    for (const character of code) expect(CONSULT_CODE_ALPHABET).toContain(character)
    expect(generateConsultCode()).not.toBe(code)
  })

  it('compara códigos en tiempo constante y normaliza mayúsculas', () => {
    expect(normalizeRadicado(' pqrsd-2026-000001 ')).toBe('PQRSD-2026-000001')
    expect(normalizeConsultCode(' abcd2345 ')).toBe('ABCD2345')
    expect(safeConsultCodeEquals('ABCD2345', 'abcd2345')).toBe(true)
    expect(safeConsultCodeEquals('ABCD2345', 'ABCD2346')).toBe(false)
    expect(safeConsultCodeEquals('ABCD2345', undefined)).toBe(false)
  })
})
