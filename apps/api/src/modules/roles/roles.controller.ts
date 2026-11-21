import {
  assignPermissionsSchema,
  createRoleSchema,
  roleListQuerySchema,
  roleListResponseSchema,
  rolePermissionsResponseSchema,
  roleResponseSchema,
  updateRoleSchema,
} from '@cpgmae/contracts/rbac'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { createRbacService } from './roles.service.js'

export function createRolesController(service: ReturnType<typeof createRbacService>) {
  return {
    list: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(roleListQuerySchema, request.query)
      const result = await service.listRoles(query)
      response
        .status(200)
        .json(roleListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const role = await service.getRole(String(request.params.id))
      response.status(200).json(roleResponseSchema.parse({ data: role, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createRoleSchema, request.body)
      const role = await service.createRole(input, requestActor(request))
      response.status(201).json(roleResponseSchema.parse({ data: role, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateRoleSchema, request.body)
      const role = await service.updateRole(String(request.params.id), input, requestActor(request))
      response.status(200).json(roleResponseSchema.parse({ data: role, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.deleteRole(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    listPermissions: async (request: Request, response: Response): Promise<void> => {
      const permissions = await service.listRolePermissions(String(request.params.id))
      response.status(200).json(
        rolePermissionsResponseSchema.parse({
          data: permissions.map((permission) => ({
            ...permission,
            createdAt: permission.createdAt.toISOString(),
            updatedAt: permission.updatedAt.toISOString(),
          })),
          meta: {},
        }),
      )
    },
    assignPermissions: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(assignPermissionsSchema, request.body)
      await service.assignPermissions(
        String(request.params.id),
        input.permissionIds,
        requestActor(request),
      )
      response.status(204).send()
    },
  }
}
