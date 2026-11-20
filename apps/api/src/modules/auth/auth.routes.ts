import { Router } from 'express'
import type { AuthContextService } from './auth-context.js'
import { getMeController } from './auth.controller.js'
import { createRequireSession } from './middlewares/require-session.js'

export function createAuthRouter(authContextService: AuthContextService): Router {
  const router = Router()
  router.get('/me', createRequireSession(authContextService), getMeController)
  return router
}
