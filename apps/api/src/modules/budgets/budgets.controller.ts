import {
  budgetItemResponseSchema,
  budgetListQuerySchema,
  budgetListResponseSchema,
  budgetResponseSchema,
  createBudgetItemSchema,
  createBudgetSchema,
  deleteBudgetItemSchema,
  publicBudgetListQuerySchema,
  updateBudgetItemSchema,
  updateBudgetSchema,
} from '@cpgmae/contracts/mission'
import type { Request, Response } from 'express'
import { AppError } from '../../http/errors/app-error.js'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { BudgetsService } from './budgets.service.js'

function yearParam(value: unknown): number {
  const year = Number(value)
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw new AppError('VALIDATION_ERROR', 'El año del presupuesto no es válido.')
  }
  return year
}

export function createBudgetsController(service: BudgetsService) {
  return {
    listAdmin: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(budgetListQuerySchema, request.query)
      const result = await service.listAdmin(query)
      response
        .status(200)
        .json(budgetListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublic: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicBudgetListQuerySchema, request.query)
      const result = await service.listPublic(query)
      response
        .status(200)
        .json(budgetListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const budget = await service.getById(String(request.params.id))
      response.status(200).json(budgetResponseSchema.parse({ data: budget, meta: {} }))
    },
    getPublic: async (request: Request, response: Response): Promise<void> => {
      const budget = await service.getByYear(yearParam(request.params.year))
      response.status(200).json(budgetResponseSchema.parse({ data: budget, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createBudgetSchema, request.body)
      const budget = await service.create(input, requestActor(request))
      response.status(201).json(budgetResponseSchema.parse({ data: budget, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateBudgetSchema, request.body)
      const budget = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(budgetResponseSchema.parse({ data: budget, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const budget = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(budgetResponseSchema.parse({ data: budget, meta: {} }))
    },
    addItem: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createBudgetItemSchema, request.body)
      const item = await service.addItem(String(request.params.id), input, requestActor(request))
      response.status(201).json(budgetItemResponseSchema.parse({ data: item, meta: {} }))
    },
    updateItem: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateBudgetItemSchema, request.body)
      const itemId = request.params.itemId === undefined ? input.id : String(request.params.itemId)
      if (itemId === undefined) {
        throw new AppError('VALIDATION_ERROR', 'Falta el identificador del rubro.')
      }
      const item = await service.updateItem(
        String(request.params.id),
        itemId,
        input,
        requestActor(request),
      )
      response.status(200).json(budgetItemResponseSchema.parse({ data: item, meta: {} }))
    },
    removeItem: async (request: Request, response: Response): Promise<void> => {
      const itemId =
        request.params.itemId === undefined
          ? parseInput(deleteBudgetItemSchema, request.body).id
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
