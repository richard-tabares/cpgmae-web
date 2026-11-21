import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import type { AppError } from '../errors/app-error.js'
import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  createCsrfGuard,
  createCsrfService,
  readCookie,
} from './csrf.js'

const SECRET = 'test-secret-with-at-least-thirty-two-characters'

describe('servicio CSRF', () => {
  it('emite tokens firmados y los verifica', () => {
    const service = createCsrfService({ secret: SECRET })
    const issued = service.issue()

    expect(issued.token.split('.')).toHaveLength(2)
    expect(service.verify(issued.token)).toEqual({
      valid: true,
      expiresAt: issued.expiresAt,
    })
  })

  it('rechaza carga útil, firma, versión y formato manipulados', () => {
    const service = createCsrfService({ secret: SECRET })
    const issued = service.issue()
    const [payload, signature] = issued.token.split('.')

    expect(service.verify('sin-separador')).toEqual({ valid: false })
    expect(service.verify(`${payload}.firma-invalida`)).toEqual({ valid: false })
    expect(service.verify(`${payload}x.${signature}`)).toEqual({ valid: false })

    const altered = Buffer.from(
      JSON.stringify({ v: 2, iat: Math.floor(Date.now() / 1_000), nonce: 'x'.repeat(32) }),
    ).toString('base64url')
    expect(service.verify(`${altered}.${signature}`)).toEqual({ valid: false })
    expect(service.verify(`${Buffer.from('no-json').toString('base64url')}.${signature}`)).toEqual({
      valid: false,
    })
    expect(service.verify(`.${signature}`)).toEqual({ valid: false })
  })

  it('rechaza tokens expirados y con emisión futura', () => {
    const now = new Date('2026-11-20T12:00:00.000Z')
    const signer = createCsrfService({ secret: SECRET, now: () => now })
    const issued = signer.issue()

    const atExpiry = createCsrfService({
      secret: SECRET,
      now: () => new Date(issued.expiresAt.getTime()),
    })
    expect(atExpiry.verify(issued.token)).toEqual({ valid: false })

    const future = new Date(now.getTime() + 61_000)
    const futureService = createCsrfService({ secret: SECRET, now: () => future })
    const futureIssued = futureService.issue()
    expect(signer.verify(futureIssued.token)).toEqual({ valid: false })
  })

  it('lee cookies codificadas', () => {
    expect(readCookie('a=1; cpgmae.csrf=abc.def; b=2', CSRF_COOKIE_NAME)).toBe('abc.def')
    expect(readCookie('otra=1', CSRF_COOKIE_NAME)).toBeNull()
    expect(readCookie(undefined, CSRF_COOKIE_NAME)).toBeNull()
    expect(readCookie('cpgmae.csrf=%E0%A4%A', CSRF_COOKIE_NAME)).toBe('%E0%A4%A')
  })
})

function app(service = createCsrfService({ secret: SECRET })) {
  const instance = express()
  instance.use(createCsrfGuard(service))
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

describe('guard CSRF', () => {
  it('omite métodos seguros', async () => {
    expect((await request(app()).get('/api/v1/test')).status).toBe(200)
  })

  it('rechaza cookie o cabecera ausentes y valores distintos', async () => {
    for (const setup of [
      (test: request.Test) => test,
      (test: request.Test) => test.set('Cookie', `${CSRF_COOKIE_NAME}=token`),
      (test: request.Test) => test.set(CSRF_HEADER_NAME, 'token'),
      (test: request.Test) =>
        test.set('Cookie', `${CSRF_COOKIE_NAME}=token`).set(CSRF_HEADER_NAME, 'otro'),
    ]) {
      const response = await setup(request(app()).post('/api/v1/test'))
      expect(response.status).toBe(403)
      expect((response.body as { details: unknown }).details).toEqual({ reason: 'csrf_failed' })
    }
  })

  it('rechaza tokens inválidos y acepta tokens válidos coincidentes', async () => {
    const service = createCsrfService({ secret: SECRET })
    const issued = service.issue()

    const invalid = await request(app(service))
      .post('/api/v1/test')
      .set('Cookie', `${CSRF_COOKIE_NAME}=${issued.token}x`)
      .set(CSRF_HEADER_NAME, `${issued.token}x`)
    expect(invalid.status).toBe(403)

    const valid = await request(app(service))
      .post('/api/v1/test')
      .set('Cookie', `${CSRF_COOKIE_NAME}=${issued.token}`)
      .set(CSRF_HEADER_NAME, issued.token)
    expect(valid.status).toBe(200)
  })
})
