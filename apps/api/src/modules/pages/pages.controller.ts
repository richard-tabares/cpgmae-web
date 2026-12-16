import {
  createPageSchema,
  pageListQuerySchema,
  pageListResponseSchema,
  pageResponseSchema,
  publicPageListQuerySchema,
  updatePageSchema,
} from '@cpgmae/contracts/content'
import type { Request, Response } from 'express'
import { parseInput } from '../../http/validation.js'
import { requestActor } from '../../http/request-actor.js'
import type { PagesService } from './pages.service.js'

export function createPagesController(service: PagesService) {
  return {
    listAdmin: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(pageListQuerySchema, request.query)
      const result = await service.listAdmin(query)
      response
        .status(200)
        .json(pageListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublic: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicPageListQuerySchema, request.query)
      const result = await service.listPublic(query)
      response
        .status(200)
        .json(pageListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const page = await service.getById(String(request.params.id))
      response.status(200).json(pageResponseSchema.parse({ data: page, meta: {} }))
    },
    getPublic: async (request: Request, response: Response): Promise<void> => {
      const page = await service.getBySlug(String(request.params.slug))
      response.status(200).json(pageResponseSchema.parse({ data: page, meta: {} }))
    },
    preview: async (request: Request, response: Response): Promise<void> => {
      const page = await service.preview(String(request.params.id))
      response.setHeader('Cache-Control', 'no-store')
      response.status(200).json(pageResponseSchema.parse({ data: page, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createPageSchema, request.body)
      const page = await service.create(input, requestActor(request))
      response.status(201).json(pageResponseSchema.parse({ data: page, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updatePageSchema, request.body)
      const page = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(pageResponseSchema.parse({ data: page, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const page = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(pageResponseSchema.parse({ data: page, meta: {} }))
    },
    permanentDelete: async (request: Request, response: Response): Promise<void> => {
      await service.permanentDelete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
