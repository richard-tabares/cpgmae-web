import {
  createRedirectSchema,
  publicRedirectQuerySchema,
  publicRedirectResponseSchema,
  redirectListQuerySchema,
  redirectListResponseSchema,
  redirectResponseSchema,
  updateRedirectSchema,
} from '@cpgmae/contracts/content'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { RedirectsService } from './redirects.service.js'

export function createRedirectsController(service: RedirectsService) {
  return {
    resolve: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicRedirectQuerySchema, request.query)
      const redirect = await service.resolve(query.path)
      response.status(200).json(publicRedirectResponseSchema.parse({ data: redirect, meta: {} }))
    },
    list: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(redirectListQuerySchema, request.query)
      const result = await service.list(query)
      response
        .status(200)
        .json(redirectListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const redirect = await service.getById(String(request.params.id))
      response.status(200).json(redirectResponseSchema.parse({ data: redirect, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createRedirectSchema, request.body)
      const redirect = await service.create(input, requestActor(request))
      response.status(201).json(redirectResponseSchema.parse({ data: redirect, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateRedirectSchema, request.body)
      const redirect = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(redirectResponseSchema.parse({ data: redirect, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const redirect = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(redirectResponseSchema.parse({ data: redirect, meta: {} }))
    },
    permanentDelete: async (request: Request, response: Response): Promise<void> => {
      await service.permanentDelete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
