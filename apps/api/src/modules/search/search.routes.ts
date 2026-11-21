import { Router } from 'express'
import type { RequestHandler } from 'express'
import { createSearchController } from './search.controller.js'
import { createSearchRateLimiter } from './search.rate-limit.js'
import type { SearchService } from './search.service.js'

export function createPublicSearchRouter(
  service: SearchService,
  rateLimiter: RequestHandler = createSearchRateLimiter(),
): Router {
  const router = Router()
  const controller = createSearchController(service)

  router.get('/', rateLimiter, controller.search)

  return router
}
