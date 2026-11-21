import type { Request, RequestHandler } from 'express'
import rateLimit from 'express-rate-limit'
import { AppError } from '../../http/errors/app-error.js'

export const PQRSD_SUBMISSION_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1_000
export const PQRSD_SUBMISSION_RATE_LIMIT_MAX = 5
export const PQRSD_QUERY_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1_000
export const PQRSD_QUERY_RATE_LIMIT_MAX = 30

type RateLimitRequest = Request & {
  rateLimit?: {
    resetTime?: Date
  }
}

function retryAfterSeconds(request: Request, fallbackWindowMs: number): number {
  const resetTime = (request as RateLimitRequest).rateLimit?.resetTime
  return Math.max(
    1,
    Math.ceil(((resetTime?.getTime() ?? Date.now() + fallbackWindowMs) - Date.now()) / 1_000),
  )
}

function rateLimiter(message: string, options: { windowMs: number; max: number }): RequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    validate: false,
    handler: (request, response, next, usedOptions) => {
      const seconds = retryAfterSeconds(request, usedOptions.windowMs)
      response.setHeader('Retry-After', String(seconds))
      next(new AppError('RATE_LIMITED', message, { details: { retryAfterSeconds: seconds } }))
    },
  })
}

export function createPqrsdSubmissionRateLimiter(
  options: { windowMs?: number; max?: number } = {},
): RequestHandler {
  return rateLimiter('Demasiadas radicaciones. Intenta más tarde.', {
    windowMs: options.windowMs ?? PQRSD_SUBMISSION_RATE_LIMIT_WINDOW_MS,
    max: options.max ?? PQRSD_SUBMISSION_RATE_LIMIT_MAX,
  })
}

export function createPqrsdQueryRateLimiter(
  options: { windowMs?: number; max?: number } = {},
): RequestHandler {
  return rateLimiter('Demasiadas consultas. Intenta más tarde.', {
    windowMs: options.windowMs ?? PQRSD_QUERY_RATE_LIMIT_WINDOW_MS,
    max: options.max ?? PQRSD_QUERY_RATE_LIMIT_MAX,
  })
}
