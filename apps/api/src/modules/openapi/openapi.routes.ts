import { Router } from 'express'
import { createOpenApiController } from './openapi.controller.js'

export function createOpenApiRouter(): Router {
  const router = Router()
  const controller = createOpenApiController()
  router.get('/', controller.get)
  return router
}
