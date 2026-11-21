import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { errorResponseSchema } from '@cpgmae/contracts/common'
import { createErrorHandler } from '../../http/middlewares/error-handler.js'
import { createRequestIdMiddleware } from '../../http/middlewares/request-id.js'
import { createPqrsdSubmissionRateLimiter } from './pqrsd.rate-limit.js'

describe('rate limit PQRSD', () => {
  it('responde 429 uniforme con Retry-After al superar las radicaciones', async () => {
    const instance = express()
    instance.use(createRequestIdMiddleware())
    instance.post(
      '/pqrsd',
      createPqrsdSubmissionRateLimiter({ windowMs: 60_000, max: 2 }),
      (_request, response) => {
        response.status(201).json({ ok: true })
      },
    )
    instance.use(
      createErrorHandler({
        logger: { warn: () => undefined, error: () => undefined } as never,
      }),
    )

    await request(instance).post('/pqrsd').expect(201)
    await request(instance).post('/pqrsd').expect(201)
    const limited = await request(instance).post('/pqrsd').expect(429)

    expect(limited.headers['retry-after']).toMatch(/^\d+$/)
    const parsed = errorResponseSchema.parse(limited.body)
    expect(parsed.error.code).toBe('RATE_LIMITED')
    const details = parsed.error.details as { retryAfterSeconds?: number }
    expect(details.retryAfterSeconds).toEqual(expect.any(Number))
  })
})
