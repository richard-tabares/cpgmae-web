import {
  createPermissionSchema,
  permissionListQuerySchema,
  permissionListResponseSchema,
  permissionResponseSchema,
  updatePermissionSchema,
} from '@cpgmae/contracts/rbac'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { createRbacService } from './roles.service.js'

export function createPermissionsController(service: ReturnType<typeof createRbacService>) {
  return {
    list: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(permissionListQuerySchema, request.query)
      const result = await service.listPermissions(query)
      response
        .status(200)
        .json(permissionListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const permission = await service.getPermission(String(request.params.id))
      response.status(200).json(permissionResponseSchema.parse({ data: permission, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createPermissionSchema, request.body)
      const permission = await service.createPermission(input, requestActor(request))
      response.status(201).json(permissionResponseSchema.parse({ data: permission, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updatePermissionSchema, request.body)
      const permission = await service.updatePermission(
        String(request.params.id),
        input,
        requestActor(request),
      )
      response.status(200).json(permissionResponseSchema.parse({ data: permission, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.deletePermission(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
