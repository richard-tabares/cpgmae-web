import {
  contractDocumentResponseSchema,
  contractListQuerySchema,
  contractListResponseSchema,
  contractResponseSchema,
  createContractDocumentSchema,
  createContractSchema,
  deleteContractDocumentSchema,
  publicContractListQuerySchema,
  updateContractSchema,
} from '@cpgmae/contracts/mission'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { ContractsService } from './contracts.service.js'

export function createContractsController(service: ContractsService) {
  return {
    listAdmin: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(contractListQuerySchema, request.query)
      const result = await service.listAdmin(query)
      response
        .status(200)
        .json(contractListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublic: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicContractListQuerySchema, request.query)
      const result = await service.listPublic(query)
      response
        .status(200)
        .json(contractListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const contract = await service.getById(String(request.params.id))
      response.status(200).json(contractResponseSchema.parse({ data: contract, meta: {} }))
    },
    getPublic: async (request: Request, response: Response): Promise<void> => {
      const contract = await service.getBySlug(String(request.params.slug))
      response.status(200).json(contractResponseSchema.parse({ data: contract, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createContractSchema, request.body)
      const contract = await service.create(input, requestActor(request))
      response.status(201).json(contractResponseSchema.parse({ data: contract, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateContractSchema, request.body)
      const contract = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(contractResponseSchema.parse({ data: contract, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const contract = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(contractResponseSchema.parse({ data: contract, meta: {} }))
    },
    addDocument: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createContractDocumentSchema, request.body)
      const document = await service.addDocument(
        String(request.params.id),
        input,
        requestActor(request),
      )
      response.status(201).json(contractDocumentResponseSchema.parse({ data: document, meta: {} }))
    },
    removeDocument: async (request: Request, response: Response): Promise<void> => {
      const documentId =
        request.params.documentId === undefined
          ? parseInput(deleteContractDocumentSchema, request.body).documentId
          : String(request.params.documentId)
      await service.removeDocument(String(request.params.id), documentId, requestActor(request))
      response.status(204).send()
    },
    permanentDelete: async (request: Request, response: Response): Promise<void> => {
      await service.permanentDelete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
