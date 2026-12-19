import { describe, expect, it } from 'vitest'
import {
  buildSearchQuery,
  EMPTY_SEARCH_FORM_VALUES,
  readSearchFormValues,
  toSearchCandidate,
  validateSearchForm,
} from './search-query'

describe('readSearchFormValues', () => {
  it('lee los parámetros de búsqueda de la URL', () => {
    const params = new URLSearchParams(
      'q=informe&type=news&section=noticias&year=2026&from=2026-01-01&to=2026-12-31',
    )

    expect(readSearchFormValues(params)).toEqual({
      q: 'informe',
      type: 'news',
      section: 'noticias',
      year: '2026',
      from: '2026-01-01',
      to: '2026-12-31',
    })
  })

  it('usa cadenas vacías cuando no hay parámetros', () => {
    expect(readSearchFormValues(new URLSearchParams())).toEqual(EMPTY_SEARCH_FORM_VALUES)
  })
})

describe('toSearchCandidate', () => {
  it('recorta el texto y omite los campos vacíos', () => {
    expect(
      toSearchCandidate({
        ...EMPTY_SEARCH_FORM_VALUES,
        q: '  informe  ',
        type: ' news ',
        year: '   ',
      }),
    ).toEqual({ q: 'informe', type: 'news' })
  })
})

describe('validateSearchForm', () => {
  it('rechaza una búsqueda sin texto ni filtros', () => {
    const result = validateSearchForm(EMPTY_SEARCH_FORM_VALUES)

    expect(result.success).toBe(false)
    expect(result.fieldErrors.q).toContain('al menos dos caracteres')
  })

  it('rechaza un texto de un solo carácter sin filtros', () => {
    const result = validateSearchForm({ ...EMPTY_SEARCH_FORM_VALUES, q: 'a' })

    expect(result.success).toBe(false)
    expect(result.fieldErrors.q).toBe('El texto debe tener al menos dos caracteres.')
  })

  it('acepta un texto de un carácter cuando hay un filtro', () => {
    const result = validateSearchForm({ ...EMPTY_SEARCH_FORM_VALUES, q: 'a', type: 'news' })

    expect(result.success).toBe(true)
  })

  it('rechaza un rango de fechas invertido', () => {
    const result = validateSearchForm({
      ...EMPTY_SEARCH_FORM_VALUES,
      from: '2026-12-31',
      to: '2026-01-01',
    })

    expect(result.success).toBe(false)
    expect(result.fieldErrors.to).toBe('La fecha inicial no puede ser posterior a la final.')
  })

  it('acepta filtros válidos', () => {
    expect(
      validateSearchForm({
        q: 'informe',
        type: 'news',
        section: 'noticias',
        year: '2026',
        from: '2026-01-01',
        to: '2026-12-31',
      }).success,
    ).toBe(true)
  })
})

describe('buildSearchQuery', () => {
  it('construye la consulta con página, tamaño y sin campos vacíos', () => {
    expect(
      buildSearchQuery({ ...EMPTY_SEARCH_FORM_VALUES, q: ' informe ', type: 'news' }, 2),
    ).toEqual({
      q: 'informe',
      type: 'news',
      page: 2,
      pageSize: 10,
    })
  })

  it('normaliza la página mínima a 1', () => {
    expect(buildSearchQuery({ ...EMPTY_SEARCH_FORM_VALUES, q: 'informe' }, 0)).toMatchObject({
      page: 1,
    })
  })
})
