import { Router } from 'express'
import multer from 'multer'
import { createPqrsdPublicController } from './pqrsd-public.controller.js'
import type { PqrsdService } from './pqrsd-public.service.js'
import {
  createPqrsdQueryRateLimiter,
  createPqrsdSubmissionRateLimiter,
} from './pqrsd.rate-limit.js'

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
const MAX_ATTACHMENTS = 3

export function createPublicPqrsdRouter(service: PqrsdService): Router {
  const router = Router()
  const controller = createPqrsdPublicController(service)
  const queryLimiter = createPqrsdQueryRateLimiter()
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_ATTACHMENT_BYTES, files: MAX_ATTACHMENTS },
  })

  router.post(
    '/',
    createPqrsdSubmissionRateLimiter(),
    upload.array('attachments', MAX_ATTACHMENTS),
    controller.submit,
  )
  router.get('/:radicado/attachments/:attachmentId', queryLimiter, controller.download)
  router.get('/:radicado', queryLimiter, controller.get)

  return router
}
