import { describe, expect, it } from 'vitest'
import { revalidateRequestSchema } from './revalidation'

describe('revalidateRequestSchema', () => {
  it('acepta rutas internas', () => {
    const parsed = revalidateRequestSchema.safeParse({
      paths: ['/noticias', '/transparencia/info-entidad'],
    })
    expect(parsed.success).toBe(true)
  })

  it('rechaza rutas de API, BFF y panel', () => {
    for (const path of ['/api/v1/news', '/bff/revalidate', '/gestion']) {
      expect(revalidateRequestSchema.safeParse({ paths: [path] }).success).toBe(false)
    }
  })

  it('rechaza listas vacías', () => {
    expect(revalidateRequestSchema.safeParse({ paths: [] }).success).toBe(false)
  })
})
