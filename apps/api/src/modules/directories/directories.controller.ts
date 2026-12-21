import {
  createDirectoryEntrySchema,
  directoryEntryListQuerySchema,
  directoryEntryListResponseSchema,
  directoryEntryResponseSchema,
  publicDirectoryEntryListQuerySchema,
  reorderDirectoryEntriesSchema,
  updateDirectoryEntrySchema,
} from '@cpgmae/contracts/content'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { DirectoriesService } from './directories.service.js'

export function createDirectoriesController(service: DirectoriesService) {
  return {
    listAdmin: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(directoryEntryListQuerySchema, request.query)
      const result = await service.listAdmin(query)
      response
        .status(200)
        .json(directoryEntryListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublic: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicDirectoryEntryListQuerySchema, request.query)
      const result = await service.listPublic(query)
      response
        .status(200)
        .json(directoryEntryListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const entry = await service.getById(String(request.params.id))
      response.status(200).json(directoryEntryResponseSchema.parse({ data: entry, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createDirectoryEntrySchema, request.body)
      const entry = await service.create(input, requestActor(request))
      response.status(201).json(directoryEntryResponseSchema.parse({ data: entry, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateDirectoryEntrySchema, request.body)
      const entry = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(directoryEntryResponseSchema.parse({ data: entry, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const entry = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(directoryEntryResponseSchema.parse({ data: entry, meta: {} }))
    },
    reorder: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(reorderDirectoryEntriesSchema, request.body)
      await service.reorder(input, requestActor(request))
      response.status(204).send()
    },
  }
}
