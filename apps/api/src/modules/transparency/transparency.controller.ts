import {
  createTransparencyItemSchema,
  createTransparencySubsectionSchema,
  reorderTransparencySubsectionsSchema,
  transparencyItemResponseSchema,
  transparencyItemsResponseSchema,
  transparencyLandingItemsResponseSchema,
  transparencyLandingResponseSchema,
  transparencyActiveContentQuerySchema,
  transparencyActiveContentResponseSchema,
  transparencyItemListQuerySchema,
  transparencySectionResponseSchema,
  transparencySubsectionResponseSchema,
  updateTransparencySectionSchema,
  updateTransparencySubsectionSchema,
} from '@cpgmae/contracts/mission'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { TransparencyService } from './transparency.service.js'

export function createTransparencyController(service: TransparencyService) {
  return {
    landing: async (_request: Request, response: Response): Promise<void> => {
      const landing = await service.landing()
      response
        .status(200)
        .json(transparencyLandingItemsResponseSchema.parse({ data: landing, meta: {} }))
    },
    listSections: async (_request: Request, response: Response): Promise<void> => {
      const landing = await service.listSections()
      response
        .status(200)
        .json(transparencyLandingResponseSchema.parse({ data: landing, meta: {} }))
    },
    getSection: async (request: Request, response: Response): Promise<void> => {
      const section = await service.getSection(String(request.params.code))
      response
        .status(200)
        .json(transparencySectionResponseSchema.parse({ data: section, meta: {} }))
    },
    updateSection: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateTransparencySectionSchema, request.body)
      const section = await service.updateSection(
        String(request.params.id),
        input,
        requestActor(request),
      )
      response
        .status(200)
        .json(transparencySectionResponseSchema.parse({ data: section, meta: {} }))
    },
    deleteSection: async (_request: Request, response: Response): Promise<void> => {
      await service.deleteSection()
      response.status(204).send()
    },
    createSubsection: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createTransparencySubsectionSchema, request.body)
      const subsection = await service.createSubsection(
        String(request.params.sectionId),
        input,
        requestActor(request),
      )
      response
        .status(201)
        .json(transparencySubsectionResponseSchema.parse({ data: subsection, meta: {} }))
    },
    updateSubsection: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateTransparencySubsectionSchema, request.body)
      const subsection = await service.updateSubsection(
        String(request.params.id),
        input,
        requestActor(request),
      )
      response
        .status(200)
        .json(transparencySubsectionResponseSchema.parse({ data: subsection, meta: {} }))
    },
    deleteSubsection: async (request: Request, response: Response): Promise<void> => {
      await service.deleteSubsection(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    reorderSubsections: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(reorderTransparencySubsectionsSchema, request.body)
      await service.reorderSubsections(input, requestActor(request))
      response.status(204).send()
    },
    searchContents: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(transparencyActiveContentQuerySchema, request.query)
      const result = await service.searchContents(query)
      response
        .status(200)
        .json(transparencyActiveContentResponseSchema.parse({ data: result, meta: {} }))
    },
    listItems: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(transparencyItemListQuerySchema, request.query)
      const result = await service.listItems(query.subsectionId)
      response.status(200).json(transparencyItemsResponseSchema.parse({ data: result, meta: {} }))
    },
    createItem: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createTransparencyItemSchema, request.body)
      const item = await service.createItem(input, requestActor(request))
      response.status(201).json(transparencyItemResponseSchema.parse({ data: item, meta: {} }))
    },
    deleteItem: async (request: Request, response: Response): Promise<void> => {
      await service.deleteItem(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
