import {
  createEventSchema,
  eventListQuerySchema,
  eventListResponseSchema,
  eventResponseSchema,
  publicEventListQuerySchema,
  updateEventSchema,
} from '@cpgmae/contracts/content'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { EventsService } from './events.service.js'

export function createEventsController(service: EventsService) {
  return {
    listAdmin: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(eventListQuerySchema, request.query)
      const result = await service.listAdmin(query)
      response
        .status(200)
        .json(eventListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublic: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicEventListQuerySchema, request.query)
      const result = await service.listPublic(query)
      response
        .status(200)
        .json(eventListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const event = await service.getById(String(request.params.id))
      response.status(200).json(eventResponseSchema.parse({ data: event, meta: {} }))
    },
    getPublic: async (request: Request, response: Response): Promise<void> => {
      const event = await service.getBySlug(String(request.params.slug))
      response.status(200).json(eventResponseSchema.parse({ data: event, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createEventSchema, request.body)
      const event = await service.create(input, requestActor(request))
      response.status(201).json(eventResponseSchema.parse({ data: event, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateEventSchema, request.body)
      const event = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(eventResponseSchema.parse({ data: event, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const event = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(eventResponseSchema.parse({ data: event, meta: {} }))
    },
    permanentDelete: async (request: Request, response: Response): Promise<void> => {
      await service.permanentDelete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
