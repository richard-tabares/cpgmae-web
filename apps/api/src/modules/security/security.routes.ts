import { Router } from 'express'
import type { SecurityController } from './security.controller.js'

export function createSecurityRouter(controller: SecurityController): Router {
  const router = Router()
  router.get('/csrf', controller.csrf)
  return router
}
