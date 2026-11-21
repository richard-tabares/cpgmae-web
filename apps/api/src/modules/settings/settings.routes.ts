import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createSettingsController } from './settings.controller.js'
import type { SettingsService } from './settings.service.js'

export function createAdminSettingsRouter(
  authContextService: AuthContextService,
  service: SettingsService,
): Router {
  const router = Router()
  const controller = createSettingsController(service)
  const read = createRequirePermission(authContextService, 'settings:read')
  const write = createRequirePermission(authContextService, 'settings:write')

  router.get('/', read, controller.list)
  router.put('/:key', write, controller.update)
  router.delete('/:key', write, controller.delete)

  return router
}

export function createPublicSettingsRouter(service: SettingsService): Router {
  const router = Router()
  const controller = createSettingsController(service)

  router.get('/public', controller.getPublic)

  return router
}
