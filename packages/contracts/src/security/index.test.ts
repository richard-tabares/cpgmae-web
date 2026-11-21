import { describe, expect, it } from 'vitest'
import { csrfTokenResponseSchema } from './index.js'

describe('contrato CSRF', () => {
  it('acepta una respuesta con token y expiración', () => {
    const response = csrfTokenResponseSchema.parse({
      data: { token: 'token.firmado', expiresAt: '2026-11-20T20:00:00.000Z' },
      meta: {},
    })

    expect(response.data.token).toBe('token.firmado')
  })

  it('rechaza token vacío o fecha inválida', () => {
    expect(() =>
      csrfTokenResponseSchema.parse({ data: { token: '', expiresAt: 'no-es-fecha' }, meta: {} }),
    ).toThrow()
  })
})
