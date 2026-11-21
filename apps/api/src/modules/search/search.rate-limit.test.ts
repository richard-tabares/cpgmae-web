import { errorResponseSchema } from '@cpgmae/contracts'
import express from 'express'
import pino from 'pino'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createErrorHandler } from '../../http/middlewares/error-handler.js'
import { createRequestIdMiddleware } from '../../http/middlewares/request-id.js'
import { createSearchRateLimiter } from './search.rate-limit.js'

function app() {
  const instance = express()
  instance.use(createRequestIdMiddleware())
  instance.get('/search', createSearchRateLimiter({ windowMs: 60_000, max: 2 }), (_req, res) => {
    res.status(200).json({ ok: true })
  })
  instance.use(createErrorHandler({ logger: pino({ level: 'silent' }) }))
  return instance
}

describe('createSearchRateLimiter', () => {
  it('responde 429 uniforme con Retry-After al superar el límite', async () => {
    const server = app()

    expect((await request(server).get('/search')).status).toBe(200)
    expect((await request(server).get('/search')).status).toBe(200)

    const limited = await request(server).get('/search')

    expect(limited.status).toBe(429)
    expect(limited.headers['retry-after']).toMatch(/^\d+$/)
    const parsed = errorResponseSchema.parse(limited.body)
    expect(parsed.error.code).toBe('RATE_LIMITED')
    const details = parsed.error.details as { retryAfterSeconds?: unknown } | undefined
    expect(typeof details?.retryAfterSeconds).toBe('number')
  })
})
