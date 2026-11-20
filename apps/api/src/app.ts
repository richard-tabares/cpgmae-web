import { toNodeHandler } from 'better-auth/node'
import express from 'express'
import type { Express } from 'express'
import type { Container } from './container.js'
import { createApiRouter } from './http/api-router.js'
import { createErrorHandler } from './http/middlewares/error-handler.js'
import { createNotFoundHandler } from './http/middlewares/not-found.js'
import { createRequestIdMiddleware } from './http/middlewares/request-id.js'
import { createRequestLogger } from './http/middlewares/request-logger.js'

export function createApp(container: Container): Express {
  const app = express()

  app.disable('x-powered-by')
  app.set('trust proxy', container.env.TRUST_PROXY)
  app.use(createRequestIdMiddleware())
  app.use(createRequestLogger(container.logger))
  app.all('/api/auth/*splat', toNodeHandler(container.auth))
  app.use(express.json({ limit: '1mb' }))
  app.use('/api', createApiRouter(container))
  app.use(createNotFoundHandler())
  app.use(createErrorHandler({ logger: container.logger }))

  return app
}
