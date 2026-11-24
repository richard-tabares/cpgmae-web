import { describe, expect, it } from 'vitest'
import { buildListHref, parsePage, readBool, readParam } from './url'

describe('utilidades de URL del panel', () => {
  it('interpreta la página', () => {
    expect(parsePage(undefined)).toBe(1)
    expect(parsePage('3')).toBe(3)
    expect(parsePage('0')).toBe(1)
    expect(parsePage('abc')).toBe(1)
    expect(parsePage(['2', '4'])).toBe(2)
  })

  it('lee parámetros y booleanos', () => {
    expect(readParam(['abc'])).toBe('abc')
    expect(readParam('')).toBeUndefined()
    expect(readBool('true')).toBe(true)
    expect(readBool('false')).toBe(false)
  })

  it('construye el enlace conservando filtros', () => {
    expect(buildListHref('/gestion/paginas', { q: 'hola', section: 'planes' }, 2)).toBe(
      '/gestion/paginas?q=hola&section=planes&page=2',
    )
    expect(buildListHref('/gestion/paginas', { q: '' }, 1)).toBe('/gestion/paginas')
  })
})
