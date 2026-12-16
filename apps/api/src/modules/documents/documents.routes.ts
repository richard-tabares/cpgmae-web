import { Router } from 'express'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { assertVersionParam, createDocumentsController } from './documents.controller.js'
import type { DocumentsService } from './documents.service.js'

export function createAdminDocumentsRouter(
  authContextService: AuthContextService,
  service: DocumentsService,
): Router {
  const router = Router()
  const controller = createDocumentsController(service)
  const read = createRequirePermission(authContextService, 'documents:read')
  const write = createRequirePermission(authContextService, 'documents:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/', read, controller.list)
  router.post('/', write, controller.create)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)
  router.get('/:id/versions', read, controller.versions)
  router.post('/:id/versions', write, controller.addVersion)

  return router
}

export function createPublicDocumentsRouter(service: DocumentsService): Router {
  const router = Router()
  const controller = createDocumentsController(service)

  router.get('/', controller.list)
  router.get('/:slug/download', controller.download)
  router.get('/:slug/versions', controller.publicVersions)
  router.get('/:slug/versions/:version/download',
    (request, _response, next) => {
      try {
        const version =
          typeof request.params.version === 'string' ? request.params.version : undefined
        assertVersionParam(version)
        next()
      } catch (error) {
        next(error)
      }
    },
    controller.download,
  )
  router.get('/:slug', controller.getPublic)

  return router
}
