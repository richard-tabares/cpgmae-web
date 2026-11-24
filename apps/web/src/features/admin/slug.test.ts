import { describe, expect, it } from 'vitest'
import { slugify } from './slug'

describe('slugify', () => {
  it('normaliza acentos y espacios', () => {
    expect(slugify('Noticia: Año 2026 / Última')).toBe('noticia-ano-2026-ultima')
  })

  it('recorta guiones sobrantes', () => {
    expect(slugify('  --Hola mundo--  ')).toBe('hola-mundo')
  })
})
