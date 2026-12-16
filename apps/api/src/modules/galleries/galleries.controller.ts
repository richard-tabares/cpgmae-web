import {
  createGalleryItemSchema,
  createGallerySchema,
  deleteGalleryItemSchema,
  galleryItemResponseSchema,
  galleryListQuerySchema,
  galleryListResponseSchema,
  galleryResponseSchema,
  publicGalleryListQuerySchema,
  reorderGalleryItemsSchema,
  updateGalleryItemSchema,
  updateGallerySchema,
} from '@cpgmae/contracts/content'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { GalleriesService } from './galleries.service.js'

export function createGalleriesController(service: GalleriesService) {
  return {
    listAdmin: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(galleryListQuerySchema, request.query)
      const result = await service.listAdmin(query)
      response
        .status(200)
        .json(galleryListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublic: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicGalleryListQuerySchema, request.query)
      const result = await service.listPublic(query)
      response
        .status(200)
        .json(galleryListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const gallery = await service.getById(String(request.params.id))
      response.status(200).json(galleryResponseSchema.parse({ data: gallery, meta: {} }))
    },
    getPublic: async (request: Request, response: Response): Promise<void> => {
      const gallery = await service.getBySlug(String(request.params.slug))
      response.status(200).json(galleryResponseSchema.parse({ data: gallery, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createGallerySchema, request.body)
      const gallery = await service.create(input, requestActor(request))
      response.status(201).json(galleryResponseSchema.parse({ data: gallery, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateGallerySchema, request.body)
      const gallery = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(galleryResponseSchema.parse({ data: gallery, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const gallery = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(galleryResponseSchema.parse({ data: gallery, meta: {} }))
    },
    addItem: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createGalleryItemSchema, request.body)
      const item = await service.addItem(String(request.params.id), input, requestActor(request))
      response.status(201).json(galleryItemResponseSchema.parse({ data: item, meta: {} }))
    },
    updateItem: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateGalleryItemSchema, request.body)
      const item = await service.updateItem(
        String(request.params.id),
        String(request.params.itemId),
        input,
        requestActor(request),
      )
      response.status(200).json(galleryItemResponseSchema.parse({ data: item, meta: {} }))
    },
    reorderItems: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(reorderGalleryItemsSchema, request.body)
      const gallery = await service.reorderItems(
        String(request.params.id),
        input,
        requestActor(request),
      )
      response.status(200).json(galleryResponseSchema.parse({ data: gallery, meta: {} }))
    },
    deleteItem: async (request: Request, response: Response): Promise<void> => {
      const itemId =
        request.params.itemId === undefined
          ? parseInput(deleteGalleryItemSchema, request.body).itemId
          : String(request.params.itemId)
      await service.removeItem(String(request.params.id), itemId, requestActor(request))
      response.status(204).send()
    },
    permanentDelete: async (request: Request, response: Response): Promise<void> => {
      await service.permanentDelete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
