import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createTransparencyController } from './transparency.controller.js'
import type { TransparencyService } from './transparency.service.js'

export function createAdminTransparencyRouter(
  authContextService: AuthContextService,
  service: TransparencyService,
): Router {
  const router = Router()
  const controller = createTransparencyController(service)
  const read = createRequirePermission(authContextService, 'transparency:read')
  const write = createRequirePermission(authContextService, 'transparency:write')

  router.get('/sections', read, controller.listSections)
  router.patch('/sections/:id', write, controller.updateSection)
  router.delete('/sections/:id', write, controller.deleteSection)
  router.post('/sections/:sectionId/subsections', write, controller.createSubsection)
  router.put('/subsections/order', write, controller.reorderSubsections)
  router.patch('/subsections/:id', write, controller.updateSubsection)
  router.delete('/subsections/:id', write, controller.deleteSubsection)
  router.get('/content', read, controller.searchContents)
  router.get('/items', read, controller.listItems)
  router.post('/items', write, controller.createItem)
  router.delete('/items/:id', write, controller.deleteItem)

  return router
}

export function createPublicTransparencyRouter(service: TransparencyService): Router {
  const router = Router()
  const controller = createTransparencyController(service)

  router.get('/', controller.landing)
  router.get('/:code', controller.getSection)

  return router
}
