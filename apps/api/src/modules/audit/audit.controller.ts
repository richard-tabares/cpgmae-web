import {
  auditEventResponseSchema,
  auditListQuerySchema,
  auditListResponseSchema,
} from '@cpgmae/contracts/audit'
import type { Request, Response } from 'express'
import { parseInput } from '../../http/validation.js'
import type { createAuditViewerService } from './audit.service.js'

export function createAuditController(service: ReturnType<typeof createAuditViewerService>) {
  return {
    list: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(auditListQuerySchema, request.query)
      const result = await service.list(query)
      response
        .status(200)
        .json(auditListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const event = await service.getById(String(request.params.id))
      response.status(200).json(auditEventResponseSchema.parse({ data: event, meta: {} }))
    },
  }
}
