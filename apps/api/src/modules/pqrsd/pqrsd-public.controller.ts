import type { Request, Response } from 'express'
import {
  pqrsdLookupQuerySchema,
  pqrsdPublicResponseSchema,
  pqrsdReceiptResponseSchema,
  pqrsdSubmissionSchema,
} from '@cpgmae/contracts/pqrsd'
import { parseInput } from '../../http/validation.js'
import type { PqrsdService } from './pqrsd-public.service.js'

export function createPqrsdPublicController(service: PqrsdService) {
  return {
    submit: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(pqrsdSubmissionSchema, request.body)
      const files = Array.isArray(request.files)
        ? request.files.map((file) => ({
            buffer: file.buffer,
            originalName: file.originalname,
            mimeType: file.mimetype,
          }))
        : []
      const receipt = await service.submit(input, files)
      response.status(201).json(pqrsdReceiptResponseSchema.parse({ data: receipt, meta: {} }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(pqrsdLookupQuerySchema, request.query)
      const result = await service.getPublic(String(request.params.radicado), query)
      response.status(200).json(pqrsdPublicResponseSchema.parse({ data: result, meta: {} }))
    },
    download: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(pqrsdLookupQuerySchema, request.query)
      const file = await service.downloadAttachment(
        String(request.params.radicado),
        String(request.params.attachmentId),
        query,
      )
      response.setHeader('Content-Type', file.mimeType)
      response.setHeader('Cache-Control', 'private, no-store')
      response.setHeader(
        'Content-Disposition',
        `attachment; filename="${sanitizeHeaderValue(file.downloadName)}"`,
      )
      response.sendFile(file.path)
    },
  }
}

function sanitizeHeaderValue(value: string): string {
  return value.replaceAll(/["\r\n]/g, '_')
}
