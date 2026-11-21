import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import type { AppError } from '../errors/app-error.js'
import { createApiRateLimiter, createAuthRateLimiter } from './rate-limit.js'

function apiApp(max = 2) {
  const instance = express()
  instance.use('/api', createApiRateLimiter({ windowMs: 60_000, max }))
  instance.get('/api/health', (_request, response) => response.json({ ok: true }))
  instance.get('/api/health/ready', (_request, response) => response.json({ ok: true }))
  instance.get('/api/v1/test', (_request, response) => response.json({ ok: true }))
  instance.use(
    (
      error: AppError,
      _request: express.Request,
      response: express.Response,
      _next: express.NextFunction,
    ) => {
      void _next
      response.status(error.status).json({
        code: error.code,
        details: error.details,
        requestId: 'req',
      })
    },
  )
  return instance
}

function authApp(max = 2) {
  const instance = express()
  instance.use('/api/auth', createAuthRateLimiter({ windowMs: 900_000, max }))
  instance.post('/api/auth/sign-in/email', (_request, response) => response.json({ ok: true }))
  instance.get('/api/auth/ok', (_request, response) => response.json({ ok: true }))
  return instance
}

describe('límite general', () => {
  it('responde 429 uniforme con Retry-After al superar el límite', async () => {
    const app = apiApp(2)
    expect((await request(app).get('/api/v1/test')).status).toBe(200)
    expect((await request(app).get('/api/v1/test')).status).toBe(200)
    const response = await request(app).get('/api/v1/test')

    expect(response.status).toBe(429)
    const body = response.body as { code: string; details: { retryAfterSeconds: number } }
    expect(body.code).toBe('RATE_LIMITED')
    expect(body.details.retryAfterSeconds).toBeGreaterThan(0)
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(0)
    expect(response.headers['ratelimit']).toBeDefined()
  })

  it('exime health y readiness sin consumir cuota', async () => {
    const app = apiApp(1)
    await request(app).get('/api/health')
    await request(app).get('/api/health/ready')
    expect((await request(app).get('/api/v1/test')).status).toBe(200)
    expect((await request(app).get('/api/v1/test')).status).toBe(429)
  })
})

describe('límite de autenticación', () => {
  it('cuenta solo mutaciones y responde con formato Better Auth', async () => {
    const app = authApp(1)
    expect((await request(app).get('/api/auth/ok')).status).toBe(200)
    expect((await request(app).get('/api/auth/ok')).status).toBe(200)
    expect((await request(app).post('/api/auth/sign-in/email')).status).toBe(200)
    const response = await request(app).post('/api/auth/sign-in/email')

    expect(response.status).toBe(429)
    expect(response.body).toEqual({
      message: 'Demasiadas solicitudes de autenticación. Intenta más tarde.',
    })
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(0)
    expect(Number(response.headers['x-retry-after'])).toBeGreaterThan(0)
  })
})
