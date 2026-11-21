import type { Request, RequestHandler } from 'express'
import rateLimit from 'express-rate-limit'
import { AppError } from '../errors/app-error.js'

type RateLimitRequest = Request & {
  rateLimit?: {
    resetTime?: Date
  }
}

export type RateLimiterOptions = {
  windowMs: number
  max: number
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

function retryAfterSeconds(request: Request, fallbackWindowMs: number): number {
  const resetTime = (request as RateLimitRequest).rateLimit?.resetTime
  return Math.max(
    1,
    Math.ceil(((resetTime?.getTime() ?? Date.now() + fallbackWindowMs) - Date.now()) / 1_000),
  )
}

function isHealthPath(request: Request): boolean {
  const path = request.originalUrl.split('?')[0]
  return path === '/api/health' || path === '/api/health/ready'
}

export function createApiRateLimiter({ windowMs, max }: RateLimiterOptions): RequestHandler {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    validate: false,
    skip: isHealthPath,
    handler: (request, response, next, usedOptions) => {
      const seconds = retryAfterSeconds(request, usedOptions.windowMs)
      response.setHeader('Retry-After', String(seconds))
      next(
        new AppError('RATE_LIMITED', 'Demasiadas solicitudes. Intenta más tarde.', {
          details: { retryAfterSeconds: seconds },
        }),
      )
    },
  })
}

export function createAuthRateLimiter({ windowMs, max }: RateLimiterOptions): RequestHandler {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    validate: false,
    skip: (request) => SAFE_METHODS.has(request.method),
    handler: (request, response, next, usedOptions) => {
      void next
      const seconds = retryAfterSeconds(request, usedOptions.windowMs)
      response.setHeader('Retry-After', String(seconds))
      response.setHeader('X-Retry-After', String(seconds))
      response.status(429).json({
        message: 'Demasiadas solicitudes de autenticación. Intenta más tarde.',
      })
    },
  })
}
