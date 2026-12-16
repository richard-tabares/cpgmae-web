import {
  createMenuItemSchema,
  createMenuSchema,
  menuItemResponseSchema,
  menuListQuerySchema,
  menuListResponseSchema,
  menuLocationSchema,
  menuResponseSchema,
  publicMenuResponseSchema,
  reorderMenuItemsSchema,
  updateMenuItemSchema,
  updateMenuSchema,
} from '@cpgmae/contracts/content'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { MenusService } from './menus.service.js'

export function createMenusController(service: MenusService) {
  return {
    list: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(menuListQuerySchema, request.query)
      const result = await service.list(query)
      response
        .status(200)
        .json(menuListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const menu = await service.getById(String(request.params.id))
      response.status(200).json(menuResponseSchema.parse({ data: menu, meta: {} }))
    },
    getPublic: async (request: Request, response: Response): Promise<void> => {
      const location = parseInput(menuLocationSchema, request.params.location)
      const menu = await service.getPublicByLocation(location)
      response.status(200).json(publicMenuResponseSchema.parse({ data: menu, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createMenuSchema, request.body)
      const menu = await service.create(input, requestActor(request))
      response.status(201).json(menuResponseSchema.parse({ data: menu, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateMenuSchema, request.body)
      const menu = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(menuResponseSchema.parse({ data: menu, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const menu = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(menuResponseSchema.parse({ data: menu, meta: {} }))
    },
    createItem: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createMenuItemSchema, request.body)
      const item = await service.createItem(String(request.params.id), input, requestActor(request))
      response.status(201).json(menuItemResponseSchema.parse({ data: item, meta: {} }))
    },
    updateItem: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateMenuItemSchema, request.body)
      const item = await service.updateItem(
        String(request.params.id),
        String(request.params.itemId),
        input,
        requestActor(request),
      )
      response.status(200).json(menuItemResponseSchema.parse({ data: item, meta: {} }))
    },
    deleteItem: async (request: Request, response: Response): Promise<void> => {
      await service.deleteItem(
        String(request.params.id),
        String(request.params.itemId),
        requestActor(request),
      )
      response.status(204).send()
    },
    restoreItem: async (request: Request, response: Response): Promise<void> => {
      const item = await service.restoreItem(
        String(request.params.id),
        String(request.params.itemId),
        requestActor(request),
      )
      response.status(200).json(menuItemResponseSchema.parse({ data: item, meta: {} }))
    },
    reorderItems: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(reorderMenuItemsSchema, request.body)
      const menu = await service.reorderItems(
        String(request.params.id),
        input,
        requestActor(request),
      )
      response.status(200).json(menuResponseSchema.parse({ data: menu, meta: {} }))
    },
    permanentDelete: async (request: Request, response: Response): Promise<void> => {
      await service.permanentDelete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
