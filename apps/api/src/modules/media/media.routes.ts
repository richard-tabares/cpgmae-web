import { Router } from 'express'
import multer from 'multer'
import type { AuthContextService } from '../auth/auth-context.js'
import { createRequirePermission } from '../auth/middlewares/require-permission.js'
import { createMediaController } from './media.controller.js'
import type { MediaService } from './media.service.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
})

export function createAdminMediaRouter(
  authContextService: AuthContextService,
  service: MediaService,
): Router {
  const router = Router()
  const controller = createMediaController(service)
  const read = createRequirePermission(authContextService, 'media:read')
  const write = createRequirePermission(authContextService, 'media:write')
  const purge = createRequirePermission(authContextService, 'system:all')

  router.get('/', read, controller.list)
  router.post('/', write, upload.single('file'), controller.upload)
  router.get('/:id/download', read, controller.download)
  router.get('/:id', read, controller.get)
  router.patch('/:id', write, controller.update)
  router.delete('/:id', write, controller.delete)
  router.post('/:id/restore', write, controller.restore)
  router.delete('/:id/permanent', purge, controller.permanentDelete)

  return router
}

export function createPublicMediaRouter(service: MediaService): Router {
  const router = Router()
  const controller = createMediaController(service)

  router.get('/:id/meta', controller.meta)
  router.get('/:id', controller.serve)
  router.get('/:id/thumbnail/:size', controller.serveThumbnail)

  return router
}
