import { toNodeHandler } from 'better-auth/node'
import express from 'express'
import type { Express } from 'express'
import type { Container } from './container.js'
import { createApiRouter } from './http/api-router.js'
import { createClientIpMiddleware } from './http/security/client-ip.js'
import { createCsrfGuard } from './http/security/csrf.js'
import { createNoStoreMiddleware, createSecurityHeaders } from './http/security/headers.js'
import { normalizeAllowedOrigins, createOriginGuard } from './http/security/origin.js'
import { createApiRateLimiter, createAuthRateLimiter } from './http/security/rate-limit.js'
import { createErrorHandler } from './http/middlewares/error-handler.js'
import { createNotFoundHandler } from './http/middlewares/not-found.js'
import { createRequestIdMiddleware } from './http/middlewares/request-id.js'
import { createRequestLogger } from './http/middlewares/request-logger.js'

export function createApp(container: Container): Express {
  const app = express()
  const allowedOrigins = normalizeAllowedOrigins([
    container.env.BETTER_AUTH_URL,
    ...container.env.BETTER_AUTH_TRUSTED_ORIGINS.split(','),
  ])

  app.disable('x-powered-by')
  app.set('trust proxy', container.env.TRUST_PROXY)
  app.use(createRequestIdMiddleware())
  app.use(createRequestLogger(container.logger))
  app.use(createSecurityHeaders())
  app.use(createNoStoreMiddleware())
  app.use('/api/auth', createClientIpMiddleware())
  app.use(
    '/api/auth',
    createAuthRateLimiter({
      windowMs: container.env.SECURITY_AUTH_RATE_LIMIT_WINDOW_MS,
      max: container.env.SECURITY_AUTH_RATE_LIMIT_MAX,
    }),
  )
  app.all('/api/auth/*splat', toNodeHandler(container.auth))
  app.use(
    '/api',
    createApiRateLimiter({
      windowMs: container.env.SECURITY_API_RATE_LIMIT_WINDOW_MS,
      max: container.env.SECURITY_API_RATE_LIMIT_MAX,
    }),
  )
  app.use('/api/v1', createOriginGuard({ allowedOrigins }))
  app.use('/api/v1', createCsrfGuard(container.csrfService))
  app.use(express.json({ limit: '1mb' }))
  app.use('/api', createApiRouter(container))
  app.use(createNotFoundHandler())
  app.use(createErrorHandler({ logger: container.logger }))

  return app
}
