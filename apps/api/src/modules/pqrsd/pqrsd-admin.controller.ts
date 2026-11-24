import type { Request, Response } from 'express'
import {
  pqrsdAdminAssigneeListResponseSchema,
  pqrsdAdminDetailResponseSchema,
  pqrsdAdminExportQuerySchema,
  pqrsdAdminListQuerySchema,
  pqrsdAdminListResponseSchema,
  pqrsdAdminMessageInputSchema,
  pqrsdAssignInputSchema,
  pqrsdExtensionInputSchema,
  pqrsdReportQuerySchema,
  pqrsdReportResponseSchema,
  pqrsdStatusChangeInputSchema,
} from '@cpgmae/contracts/pqrsd'
import { uuidSchema } from '@cpgmae/contracts/common'
import { AppError } from '../../http/errors/app-error.js'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { PqrsdAdminActor, PqrsdAdminService } from './pqrsd-admin.service.js'

export function createPqrsdAdminController(service: PqrsdAdminService) {
  function idParam(request: Request): string {
    const parsed = uuidSchema.safeParse(request.params.id)
    if (!parsed.success) {
      throw new AppError('VALIDATION_ERROR', 'El identificador no es válido.')
    }
    return parsed.data
  }

  function attachmentIdParam(request: Request): string {
    const parsed = uuidSchema.safeParse(request.params.attachmentId)
    if (!parsed.success) {
      throw new AppError('VALIDATION_ERROR', 'El identificador del adjunto no es válido.')
    }
    return parsed.data
  }

  function actor(request: Request): PqrsdAdminActor {
    return { ...requestActor(request), userName: request.auth?.user.name ?? null }
  }

  return {
    list: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(pqrsdAdminListQuerySchema, request.query)
      const result = await service.list(query)
      response
        .status(200)
        .json(pqrsdAdminListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const detail = await service.getById(idParam(request))
      response.status(200).json(pqrsdAdminDetailResponseSchema.parse({ data: detail, meta: {} }))
    },
    assignees: async (_request: Request, response: Response): Promise<void> => {
      const assignees = await service.assignees()
      response
        .status(200)
        .json(pqrsdAdminAssigneeListResponseSchema.parse({ data: assignees, meta: {} }))
    },
    assign: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(pqrsdAssignInputSchema, request.body)
      const detail = await service.assign(idParam(request), input, actor(request))
      response.status(200).json(pqrsdAdminDetailResponseSchema.parse({ data: detail, meta: {} }))
    },
    createMessage: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(pqrsdAdminMessageInputSchema, request.body)
      const detail = await service.createMessage(idParam(request), input, actor(request))
      response.status(200).json(pqrsdAdminDetailResponseSchema.parse({ data: detail, meta: {} }))
    },
    changeStatus: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(pqrsdStatusChangeInputSchema, request.body)
      const detail = await service.changeStatus(idParam(request), input, actor(request))
      response.status(200).json(pqrsdAdminDetailResponseSchema.parse({ data: detail, meta: {} }))
    },
    extend: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(pqrsdExtensionInputSchema, request.body)
      const detail = await service.extend(idParam(request), input, actor(request))
      response.status(200).json(pqrsdAdminDetailResponseSchema.parse({ data: detail, meta: {} }))
    },
    downloadAttachment: async (request: Request, response: Response): Promise<void> => {
      const file = await service.downloadAttachment(idParam(request), attachmentIdParam(request))
      response.setHeader('Content-Type', file.mimeType)
      response.setHeader('Cache-Control', 'private, no-store')
      response.setHeader(
        'Content-Disposition',
        `attachment; filename="${sanitizeHeaderValue(file.downloadName)}"`,
      )
      response.sendFile(file.path)
    },
    report: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(pqrsdReportQuerySchema, request.query)
      const report = await service.report(query)
      response.status(200).json(pqrsdReportResponseSchema.parse({ data: report, meta: {} }))
    },
    exportCsv: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(pqrsdAdminExportQuerySchema, request.query)
      const file = await service.exportCsv(query, actor(request))
      response.setHeader('Content-Type', 'text/csv; charset=utf-8')
      response.setHeader('Cache-Control', 'no-store')
      response.setHeader(
        'Content-Disposition',
        `attachment; filename="${sanitizeHeaderValue(file.filename)}"`,
      )
      response.status(200).send(file.csv)
    },
  }
}

function sanitizeHeaderValue(value: string): string {
  return value.replaceAll(/["\r\n]/g, '_')
}
