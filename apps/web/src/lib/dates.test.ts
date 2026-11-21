import { describe, expect, it } from 'vitest'
import { formatDate, formatDateRange, formatDateTime } from './dates'

describe('formatDate', () => {
  it('formatea fechas en zona horaria de Colombia', () => {
    expect(formatDate('2026-11-20T12:00:00.000Z')).toContain('2026')
    expect(formatDate('2026-11-20T12:00:00.000Z')).toContain('noviembre')
  })

  it('devuelve vacío para valores inválidos', () => {
    expect(formatDate(null)).toBe('')
    expect(formatDate('no-es-fecha')).toBe('')
  })

  it('formatea rangos abiertos', () => {
    expect(formatDateRange(null, '2026-11-20')).toBe(formatDate('2026-11-20'))
    expect(formatDateRange('2026-11-20', null)).toBe(formatDate('2026-11-20'))
  })
})

describe('formatDateTime', () => {
  it('incluye la hora', () => {
    expect(formatDateTime('2026-11-20T12:00:00.000Z')).toMatch(/\d{1,2}:\d{2}/)
  })
})
