import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createPqrsdAdminController } from './pqrsd-admin.controller.js'
import type { PqrsdAdminService } from './pqrsd-admin.service.js'

export function createAdminPqrsdRouter(
  authContextService: AuthContextService,
  service: PqrsdAdminService,
): Router {
  const router = Router()
  const controller = createPqrsdAdminController(service)
  const read = createRequirePermission(authContextService, 'pqrsd:read')
  const write = createRequirePermission(authContextService, 'pqrsd:write')
  const assign = createRequirePermission(authContextService, 'pqrsd:assign')
  const exportPermission = createRequirePermission(authContextService, 'pqrsd:export')

  router.get('/reports/export.csv', exportPermission, controller.exportCsv)
  router.get('/reports', read, controller.report)
  router.get('/assignees', read, controller.assignees)
  router.get('/', read, controller.list)
  router.get('/:id/attachments/:attachmentId', read, controller.downloadAttachment)
  router.post('/:id/assign', assign, controller.assign)
  router.post('/:id/messages', write, controller.createMessage)
  router.post('/:id/status', write, controller.changeStatus)
  router.post('/:id/extension', write, controller.extend)
  router.get('/:id', read, controller.get)

  return router
}
