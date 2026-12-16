import {
  createDatasetResourceSchema,
  createDatasetSchema,
  datasetListQuerySchema,
  datasetListResponseSchema,
  datasetResourceResponseSchema,
  datasetResponseSchema,
  deleteDatasetResourceSchema,
  publicDatasetListQuerySchema,
  updateDatasetResourceSchema,
  updateDatasetSchema,
} from '@cpgmae/contracts/mission'
import type { Request, Response } from 'express'
import { AppError } from '../../http/errors/app-error.js'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { DatasetsService } from './datasets.service.js'

export function createDatasetsController(service: DatasetsService) {
  return {
    listAdmin: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(datasetListQuerySchema, request.query)
      const result = await service.listAdmin(query)
      response
        .status(200)
        .json(datasetListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublic: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicDatasetListQuerySchema, request.query)
      const result = await service.listPublic(query)
      response
        .status(200)
        .json(datasetListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const dataset = await service.getById(String(request.params.id))
      response.status(200).json(datasetResponseSchema.parse({ data: dataset, meta: {} }))
    },
    getPublic: async (request: Request, response: Response): Promise<void> => {
      const dataset = await service.getBySlug(String(request.params.slug))
      response.status(200).json(datasetResponseSchema.parse({ data: dataset, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createDatasetSchema, request.body)
      const dataset = await service.create(input, requestActor(request))
      response.status(201).json(datasetResponseSchema.parse({ data: dataset, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateDatasetSchema, request.body)
      const dataset = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(datasetResponseSchema.parse({ data: dataset, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const dataset = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(datasetResponseSchema.parse({ data: dataset, meta: {} }))
    },
    addResource: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createDatasetResourceSchema, request.body)
      const resource = await service.addResource(
        String(request.params.id),
        input,
        requestActor(request),
      )
      response.status(201).json(datasetResourceResponseSchema.parse({ data: resource, meta: {} }))
    },
    updateResource: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateDatasetResourceSchema, request.body)
      const resourceId =
        request.params.resourceId === undefined ? input.id : String(request.params.resourceId)
      if (resourceId === undefined) {
        throw new AppError('VALIDATION_ERROR', 'Falta el identificador del recurso.')
      }
      const resource = await service.updateResource(
        String(request.params.id),
        resourceId,
        input,
        requestActor(request),
      )
      response.status(200).json(datasetResourceResponseSchema.parse({ data: resource, meta: {} }))
    },
    removeResource: async (request: Request, response: Response): Promise<void> => {
      const resourceId =
        request.params.resourceId === undefined
          ? parseInput(deleteDatasetResourceSchema, request.body).id
          : String(request.params.resourceId)
      await service.removeResource(String(request.params.id), resourceId, requestActor(request))
      response.status(204).send()
    },
    permanentDelete: async (request: Request, response: Response): Promise<void> => {
      await service.permanentDelete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
