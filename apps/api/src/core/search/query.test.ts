import * as schema from '../../db/schema/index.js'
import { describe, expect, it } from 'vitest'
import {
  sanitizeSearchHighlight,
  searchSection,
  searchTextExpression,
  searchYearExpression,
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
})
