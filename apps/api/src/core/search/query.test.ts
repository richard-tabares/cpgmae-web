import * as schema from '../../db/schema/index.js'
import { describe, expect, it } from 'vitest'
import {
  buildSearchHighlight,
  escapeLikePattern,
  normalizeSearchText,
  sanitizeSearchHighlight,
  searchSection,
  searchTextExpression,
  searchYearExpression,
  splitSearchTerms,
} from './query.js'

describe('consultas de búsqueda', () => {
  it('construye expresiones SQL para año y texto', () => {
    expect(searchYearExpression(schema.searchDocuments)).toBeDefined()
    expect(searchTextExpression(schema.searchDocuments)).toBeDefined()
  })

  it('resuelve nombres de secciones conocidas y códigos libres', () => {
    expect(searchSection('planeacion')).toEqual({
      code: 'planeacion',
      name: 'Planeación, presupuesto e informes',
    })
    expect(searchSection('personalizada')).toEqual({
      code: 'personalizada',
      name: 'personalizada',
    })
    expect(searchSection(null)).toBeNull()
  })

  it('solo conserva marcas de resaltado seguras', () => {
    expect(
      sanitizeSearchHighlight(
        '<mark>Texto</mark><script>alert(1)</script><img src=x onerror=alert(1)>',
      ),
    ).toBe('<mark>Texto</mark>')
    expect(sanitizeSearchHighlight('  <b>Texto</b>  ')).toBe('Texto')
  })

  it('divide términos y normaliza sin tildes ni mayúsculas', () => {
    expect(splitSearchTerms('  Informe   Público  ')).toEqual(['Informe', 'Público'])
    expect(normalizeSearchText('Participación PÚBLICA')).toBe('participacion publica')
  })

  it('escapa caracteres especiales del patrón LIKE', () => {
    expect(escapeLikePattern('100%_\\')).toBe('100\\%\\_\\\\')
  })

  it('resalta coincidencias parciales conservando el texto original', () => {
    const highlight = buildSearchHighlight({
      title: 'Transparencia pública',
      summary: 'Información pública de la entidad',
      bodyText: 'Contenido extenso.',
      terms: ['transp'],
    })

    expect(highlight).toBe('<mark>Transp</mark>arencia pública')
  })

  it('prefiere el resumen o cuerpo cuando contienen la coincidencia', () => {
    const highlight = buildSearchHighlight({
      title: 'Contenido general',
      summary: null,
      bodyText: 'Sección de participación ciudadana para la entidad.',
      terms: ['participacion'],
    })

    expect(highlight).toBe('Sección de <mark>participación</mark> ciudadana para la entidad.')
  })
})
