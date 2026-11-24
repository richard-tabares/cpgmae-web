import { describe, expect, it } from 'vitest'
import { buildPqrsdExportHref } from './export'

describe('buildPqrsdExportHref', () => {
  it('conserva los filtros aplicados y descarta los vacíos', () => {
    const href = buildPqrsdExportHref({
      status: 'asignada',
      type: 'peticion',
      assignedTo: '123e4567-e89b-42d3-a456-426614174000',
      from: '2026-11-01',
      q: 'programa',
      to: undefined,
    })

    expect(href).toBe(
      '/api/v1/admin/pqrsd/reports/export.csv?status=asignada&type=peticion&assignedTo=123e4567-e89b-42d3-a456-426614174000&from=2026-11-01&q=programa',
    )
  })

  it('genera la URL base sin filtros', () => {
    expect(buildPqrsdExportHref({})).toBe('/api/v1/admin/pqrsd/reports/export.csv')
  })
})
