import {
  assignRolesSchema,
  createUserResponseSchema,
  createUserSchema,
  updateUserSchema,
  userListQuerySchema,
  userListResponseSchema,
  userResponseSchema,
} from '@cpgmae/contracts/users'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { createUsersService } from './users.service.js'

export function createUsersController(service: ReturnType<typeof createUsersService>) {
  return {
    list: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(userListQuerySchema, request.query)
      const result = await service.list(query)
      response.status(200).json(
        userListResponseSchema.parse({
          data: result.items,
          meta: result.meta,
        }),
      )
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const user = await service.getById(String(request.params.id))
      response.status(200).json(userResponseSchema.parse({ data: user, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createUserSchema, request.body)
      const result = await service.create(input, requestActor(request))
      response.status(201).json(
        createUserResponseSchema.parse({
          data: result,
          meta: {},
        }),
      )
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateUserSchema, request.body)
      const user = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(userResponseSchema.parse({ data: user, meta: {} }))
    },
    remove: async (request: Request, response: Response): Promise<void> => {
      await service.remove(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    deactivate: async (request: Request, response: Response): Promise<void> => {
      const user = await service.deactivate(String(request.params.id), requestActor(request))
      response.status(200).json(userResponseSchema.parse({ data: user, meta: {} }))
    },
    reactivate: async (request: Request, response: Response): Promise<void> => {
      const user = await service.reactivate(String(request.params.id), requestActor(request))
      response.status(200).json(userResponseSchema.parse({ data: user, meta: {} }))
    },
    assignRoles: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(assignRolesSchema, request.body)
      const user = await service.assignRoles(
        String(request.params.id),
        input.roleIds,
        requestActor(request),
      )
      response.status(200).json(userResponseSchema.parse({ data: user, meta: {} }))
    },
    resetPassword: async (request: Request, response: Response): Promise<void> => {
      await service.requestPasswordReset(String(request.params.id), requestActor(request))
      response.status(202).json({ data: { requested: true }, meta: {} })
    },
  }
}
