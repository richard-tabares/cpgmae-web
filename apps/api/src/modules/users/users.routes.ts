import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createRequireRole } from '../auth/middlewares/require-role.js'
import { createUsersController } from './users.controller.js'
import type { createUsersService } from './users.service.js'

export function createUsersRouter(
  authContextService: AuthContextService,
  service: ReturnType<typeof createUsersService>,
): Router {
  const router = Router()
  const controller = createUsersController(service)
  const read = createRequirePermission(authContextService, 'users:read')
  const write = createRequirePermission(authContextService, 'users:write')
  const adminOnly = createRequireRole(authContextService, 'admin')

  router.get('/', read, controller.list)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', adminOnly, controller.remove)
  router.post('/:id/deactivate', write, controller.deactivate)
  router.post('/:id/reactivate', write, controller.reactivate)
  router.put('/:id/roles', write, controller.assignRoles)
  router.post('/:id/reset-password', write, controller.resetPassword)

  return router
}
