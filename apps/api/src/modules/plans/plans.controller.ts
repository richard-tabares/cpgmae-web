import {
  createPlanSchema,
  planListQuerySchema,
  planListResponseSchema,
  planResponseSchema,
  publicPlanListQuerySchema,
  updatePlanSchema,
} from '@cpgmae/contracts/mission'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { PlansService } from './plans.service.js'

export function createPlansController(service: PlansService) {
  return {
    listAdmin: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(planListQuerySchema, request.query)
      const result = await service.listAdmin(query)
      response
        .status(200)
        .json(planListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublic: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicPlanListQuerySchema, request.query)
      const result = await service.listPublic(query)
      response
        .status(200)
        .json(planListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const item = await service.getById(String(request.params.id))
      response.status(200).json(planResponseSchema.parse({ data: item, meta: {} }))
    },
    getPublic: async (request: Request, response: Response): Promise<void> => {
      const item = await service.getBySlug(String(request.params.slug))
      response.status(200).json(planResponseSchema.parse({ data: item, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createPlanSchema, request.body)
      const item = await service.create(input, requestActor(request))
      response.status(201).json(planResponseSchema.parse({ data: item, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updatePlanSchema, request.body)
      const item = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(planResponseSchema.parse({ data: item, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const item = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(planResponseSchema.parse({ data: item, meta: {} }))
    },
    permanentDelete: async (request: Request, response: Response): Promise<void> => {
      await service.permanentDelete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
