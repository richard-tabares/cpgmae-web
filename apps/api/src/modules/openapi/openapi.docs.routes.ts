import { Router } from 'express'
import { createOpenApiDocsController } from './openapi.docs.controller.js'

export function createOpenApiDocsRouter(): Router {
  const router = Router()
  const controller = createOpenApiDocsController()

  router.get('/', controller.html)
  router.get('/assets/redoc-init.js', controller.init)
  router.get('/assets/redoc.standalone.js', controller.redoc)

  return router
}
