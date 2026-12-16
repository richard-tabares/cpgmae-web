import {
  createDocumentSchema,
  createDocumentVersionSchema,
  documentListQuerySchema,
  documentListResponseSchema,
  documentResponseSchema,
  documentVersionListResponseSchema,
  documentVersionResponseSchema,
  publicDocumentVersionListResponseSchema,
  updateDocumentSchema,
} from '@cpgmae/contracts/content'
import type { Request, Response } from 'express'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta } from '../../http/pagination.js'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { DocumentsService } from './documents.service.js'

export function createDocumentsController(service: DocumentsService) {
  return {
    list: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(documentListQuerySchema, request.query)
      const result = await service.list(query)
      response
        .status(200)
        .json(documentListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const document = await service.getById(String(request.params.id))
      response.status(200).json(documentResponseSchema.parse({ data: document, meta: {} }))
    },
    getPublic: async (request: Request, response: Response): Promise<void> => {
      const document = await service.getBySlug(String(request.params.slug))
      response.status(200).json(documentResponseSchema.parse({ data: document, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createDocumentSchema, request.body)
      const result = await service.create(input, requestActor(request))
      response.status(201).json({
        data: result.document,
        meta: { warnings: result.warnings },
      })
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateDocumentSchema, request.body)
      const document = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(documentResponseSchema.parse({ data: document, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const document = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(documentResponseSchema.parse({ data: document, meta: {} }))
    },
    versions: async (request: Request, response: Response): Promise<void> => {
      const versions = await service.versions(String(request.params.id))
      response.status(200).json(
        documentVersionListResponseSchema.parse({
          data: versions,
          meta: paginationMeta({ page: 1, pageSize: 100 }, versions.length),
        }),
      )
    },
    publicVersions: async (request: Request, response: Response): Promise<void> => {
      const versions = await service.publicVersions(String(request.params.slug))
      response.status(200).json(
        publicDocumentVersionListResponseSchema.parse({
          data: versions,
          meta: paginationMeta({ page: 1, pageSize: 100 }, versions.length),
        }),
      )
    },
    addVersion: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createDocumentVersionSchema, request.body)
      const version = await service.addVersion(
        String(request.params.id),
        input,
        requestActor(request),
      )
      response.status(201).json(documentVersionResponseSchema.parse({ data: version, meta: {} }))
    },
    download: async (request: Request, response: Response): Promise<void> => {
      const version =
        request.params.version === undefined ? undefined : Number(request.params.version)
      const file = await service.download(String(request.params.slug), version)
      response.setHeader('Content-Type', file.mimeType)
      response.setHeader('Cache-Control', 'public, max-age=3600')
      response.setHeader(
        'Content-Disposition',
        `attachment; filename="${sanitizeHeaderValue(file.downloadName)}"`,
      )
      response.sendFile(file.path)
    },
    permanentDelete: async (request: Request, response: Response): Promise<void> => {
      await service.permanentDelete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}

function sanitizeHeaderValue(value: string): string {
  return value.replaceAll(/["\r\n]/g, '_')
}

export function assertVersionParam(version: string | undefined): void {
  if (version !== undefined && (!Number.isInteger(Number(version)) || Number(version) < 1)) {
    throw new AppError('VALIDATION_ERROR', 'La versión no es válida.')
  }
}
