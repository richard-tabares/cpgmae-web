import { Router } from 'express'
import { createSitemapController } from './sitemap.controller.js'
import type { SitemapService } from './sitemap.service.js'

export function createPublicSitemapRouter(service: SitemapService): Router {
  const router = Router()
  const controller = createSitemapController(service)

  router.get('/', controller.list)

  return router
}
