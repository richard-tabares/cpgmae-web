import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createProjectsController } from './projects.controller.js'
import type { ProjectsService } from './projects.service.js'

export function createAdminProjectsRouter(
  authContextService: AuthContextService,
  service: ProjectsService,
): Router {
  const router = Router()
  const controller = createProjectsController(service)
  const read = createRequirePermission(authContextService, 'projects:read')
  const write = createRequirePermission(authContextService, 'projects:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/', read, controller.listAdmin)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)

  return router
}

export function createPublicProjectsRouter(service: ProjectsService): Router {
  const router = Router()
  const controller = createProjectsController(service)

  router.get('/', controller.listPublic)
  router.get('/:slug', controller.getPublic)

  return router
}
