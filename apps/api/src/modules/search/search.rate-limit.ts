import type { Request, RequestHandler } from 'express'
import rateLimit from 'express-rate-limit'
import { AppError } from '../../http/errors/app-error.js'

export const SEARCH_RATE_LIMIT_WINDOW_MS = 60_000
export const SEARCH_RATE_LIMIT_MAX = 30

type RateLimitRequest = Request & {
  rateLimit?: {
    resetTime?: Date
  }
}

export function createSearchRateLimiter(
  options: { windowMs?: number; max?: number } = {},
): RequestHandler {
  const windowMs = options.windowMs ?? SEARCH_RATE_LIMIT_WINDOW_MS
  const max = options.max ?? SEARCH_RATE_LIMIT_MAX

  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    validate: false,
    handler: (request, response, next, usedOptions) => {
      const resetTime = (request as RateLimitRequest).rateLimit?.resetTime
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(
          ((resetTime?.getTime() ?? Date.now() + usedOptions.windowMs) - Date.now()) / 1000,
        ),
      )

      response.setHeader('Retry-After', String(retryAfterSeconds))
      next(
        new AppError('RATE_LIMITED', 'Demasiadas solicitudes de búsqueda. Intenta más tarde.', {
          details: { retryAfterSeconds },
        }),
      )
    },
  })
}
