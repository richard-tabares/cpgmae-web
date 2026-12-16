import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createNewsController } from './news.controller.js'
import type { NewsService } from './news.service.js'

export function createAdminNewsRouter(
  authContextService: AuthContextService,
  service: NewsService,
): Router {
  const router = Router()
  const controller = createNewsController(service)
  const read = createRequirePermission(authContextService, 'news:read')
  const write = createRequirePermission(authContextService, 'news:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/categories', read, controller.listCategories)
  router.post('/categories', write, controller.createCategory)
  router.patch('/categories/:id', write, controller.updateCategory)
  router.delete('/categories/:id', write, controller.deleteCategory)
  router.get('/tags', read, controller.listTags)
  router.post('/tags', write, controller.createTag)
  router.patch('/tags/:id', write, controller.updateTag)
  router.delete('/tags/:id', write, controller.deleteTag)

  router.get('/', read, controller.listAdmin)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.get('/:id/preview', read, controller.preview)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)

  return router
}

export function createPublicNewsRouter(service: NewsService): Router {
  const router = Router()
  const controller = createNewsController(service)

  router.get('/rss.xml', controller.rss)
  router.get('/categories', controller.listPublicCategories)
  router.get('/tags', controller.listPublicTags)
  router.get('/', controller.listPublic)
  router.get('/:slug', controller.getPublic)

  return router
}
