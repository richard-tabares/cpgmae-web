import {
  createFaqSchema,
  faqListQuerySchema,
  faqListResponseSchema,
  faqResponseSchema,
  publicFaqListQuerySchema,
  reorderFaqsSchema,
  updateFaqSchema,
} from '@cpgmae/contracts/content'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { FaqsService } from './faqs.service.js'

export function createFaqsController(service: FaqsService) {
  return {
    listAdmin: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(faqListQuerySchema, request.query)
      const result = await service.listAdmin(query)
      response
        .status(200)
        .json(faqListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublic: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicFaqListQuerySchema, request.query)
      const result = await service.listPublic(query)
      response
        .status(200)
        .json(faqListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const faq = await service.getById(String(request.params.id))
      response.status(200).json(faqResponseSchema.parse({ data: faq, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createFaqSchema, request.body)
      const faq = await service.create(input, requestActor(request))
      response.status(201).json(faqResponseSchema.parse({ data: faq, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateFaqSchema, request.body)
      const faq = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(faqResponseSchema.parse({ data: faq, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const faq = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(faqResponseSchema.parse({ data: faq, meta: {} }))
    },
    reorder: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(reorderFaqsSchema, request.body)
      await service.reorderItems(input, requestActor(request))
      response.status(204).send()
    },
    permanentDelete: async (request: Request, response: Response): Promise<void> => {
      await service.permanentDelete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
