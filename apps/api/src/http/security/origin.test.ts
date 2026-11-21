import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import type { AppError } from '../errors/app-error.js'
import { createOriginGuard, normalizeAllowedOrigins } from './origin.js'

function app() {
  const instance = express()
  instance.use(createOriginGuard({ allowedOrigins: ['http://localhost:3000/'] }))
  instance.all('/api/v1/test', (_request, response) => response.json({ ok: true }))
  instance.use(
    (
      error: AppError,
      _request: express.Request,
      response: express.Response,
      _next: express.NextFunction,
    ) => {
      void _next
      response.status(error.status).json({ code: error.code, details: error.details })
    },
  )
  return instance
}

describe('validación de origen', () => {
  it('permite métodos seguros sin cabeceras', async () => {
    expect((await request(app()).get('/api/v1/test')).status).toBe(200)
    expect((await request(app()).head('/api/v1/test')).status).toBe(200)
    expect((await request(app()).options('/api/v1/test')).status).toBe(200)
  })

  it('acepta un origen permitido y normaliza la barra final', async () => {
    const response = await request(app())
      .post('/api/v1/test')
      .set('Origin', 'http://localhost:3000')
    expect(response.status).toBe(200)
    expect(normalizeAllowedOrigins(['http://localhost:3000/'])).toEqual(['http://localhost:3000'])
  })

  it('usa Referer cuando falta Origin', async () => {
    const response = await request(app())
      .post('/api/v1/test')
      .set('Referer', 'http://localhost:3000/panel/pqrsd')
    expect(response.status).toBe(200)
  })

  it.each([
    ['sin cabeceras', {}],
    ['origen null', { Origin: 'null' }],
    ['origen inválido', { Origin: 'no-es-url' }],
    ['origen no permitido', { Origin: 'https://evil.example' }],
    ['origen con ruta', { Origin: 'http://localhost:3000/panel' }],
  ])('rechaza %s', async (_name, headers) => {
    const response = await request(app()).post('/api/v1/test').set(headers)
    expect(response.status).toBe(403)
    expect(response.body).toEqual({
      code: 'FORBIDDEN',
      details: { reason: 'origin_not_allowed' },
    })
  })

  it('omite entradas inválidas de la configuración', () => {
    expect(
      normalizeAllowedOrigins([
        'http://localhost:3000',
        'null',
        'no-es-url',
        'ftp://example.test',
        ' https://portal.example.test/ ',
      ]),
    ).toEqual(['http://localhost:3000', 'https://portal.example.test'])
  })
})
