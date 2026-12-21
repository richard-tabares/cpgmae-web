import {
  mediaListQuerySchema,
  mediaListResponseSchema,
  mediaResponseSchema,
  mediaUploadFieldsSchema,
  publicMediaMetaResponseSchema,
  thumbnailSizeSchema,
  updateMediaSchema,
} from '@cpgmae/contracts/media'
import type { Request, Response } from 'express'
import { AppError } from '../../http/errors/app-error.js'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { MediaService } from './media.service.js'

export function createMediaController(service: MediaService) {
  return {
    upload: async (request: Request, response: Response): Promise<void> => {
      const file = request.file
      if (file === undefined) {
        throw new AppError('VALIDATION_ERROR', 'Debes adjuntar un archivo.')
      }

      const fields = parseInput(mediaUploadFieldsSchema, request.body)
      const result = await service.upload(
        {
          buffer: file.buffer,
          originalName: file.originalname,
          mimeType: file.mimetype,
          altText: fields.altText,
          caption: fields.caption,
          credit: fields.credit,
          title: fields.title,
          description: fields.description,
          documentType: fields.documentType,
          publicationDate: fields.publicationDate,
          source: fields.source,
          author: fields.author,
          accessibilityChecked: fields.accessibilityChecked,
          accessibilityNotes: fields.accessibilityNotes,
        },
        requestActor(request),
      )

      response.status(201).json({
        data: result.media,
        meta: { warnings: result.warnings },
      })
    },
    list: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(mediaListQuerySchema, request.query)
      const result = await service.list(query)
      response
        .status(200)
        .json(mediaListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const media = await service.getById(String(request.params.id))
      response.status(200).json(mediaResponseSchema.parse({ data: media, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateMediaSchema, request.body)
      const media = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(mediaResponseSchema.parse({ data: media, meta: {} }))
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const media = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(mediaResponseSchema.parse({ data: media, meta: {} }))
    },
    meta: async (request: Request, response: Response): Promise<void> => {
      const media = await service.getPublicMeta(String(request.params.id))
      response.status(200).json(publicMediaMetaResponseSchema.parse({ data: media, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    serve: async (request: Request, response: Response): Promise<void> => {
      const file = await service.resolvePublicFile(String(request.params.id))
      response.setHeader('Content-Type', file.mimeType)
      response.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      response.setHeader(
        'Content-Disposition',
        `inline; filename="${sanitizeHeaderValue(file.downloadName)}"`,
      )
      response.sendFile(file.path)
    },
    download: async (request: Request, response: Response): Promise<void> => {
      const file = await service.resolveAdminFile(String(request.params.id))
      response.setHeader('Content-Type', file.mimeType)
      response.setHeader('Cache-Control', 'private, no-store')
      response.setHeader(
        'Content-Disposition',
        `attachment; filename="${sanitizeHeaderValue(file.downloadName)}"`,
      )
      response.sendFile(file.path)
    },
    serveThumbnail: async (request: Request, response: Response): Promise<void> => {
      const size = parseInput(thumbnailSizeSchema, request.params.size)
      const file = await service.resolvePublicFile(String(request.params.id), size)
      response.setHeader('Content-Type', file.mimeType)
      response.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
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
