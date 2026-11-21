import type {
  CreatePermissionInput,
  CreateRoleInput,
  UpdatePermissionInput,
  UpdateRoleInput,
} from '@cpgmae/contracts/rbac'
import type { AuditService } from '../auth/audit.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createRbacRepository } from './rbac.repository.js'

type RbacRepository = ReturnType<typeof createRbacRepository>
type Actor = {
  userId: string
  ipAddress?: string | null
  userAgent?: string | null
  requestId?: string | null
}

export function createRbacService({
  repository,
  audit,
}: {
  repository: RbacRepository
  audit: AuditService
}) {
  return {
    listRoles: async (query: { q?: string; page: number; pageSize: number }) => {
      const { rows, total } = await repository.listRoles({
        q: query.q,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return {
        items: rows.map(toRole),
        meta: paginationMeta(query, total),
      }
    },
    getRole: async (id: string) => {
      const row = await repository.findRoleById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el rol.')
      return toRole(row)
    },
    createRole: async (input: CreateRoleInput, actor: Actor) => {
      const existing = await repository.findRoleBySlug(input.slug)
      if (existing !== undefined) {
        throw new AppError('CONFLICT', 'El slug del rol ya existe.')
      }
      const row = await repository.createRole({
        slug: input.slug,
        name: input.name,
        description: input.description ?? null,
        isSystem: false,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el rol.')
      await recordAudit(audit, actor, 'rbac.role_created', row.id, input)
      return toRole(row)
    },
    updateRole: async (id: string, input: UpdateRoleInput, actor: Actor) => {
      const current = await repository.findRoleById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el rol.')
      const row = await repository.updateRole(id, {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.description === undefined ? {} : { description: input.description }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el rol.')
      await recordAudit(audit, actor, 'rbac.role_updated', id, input)
      return toRole(row)
    },
    deleteRole: async (id: string, actor: Actor) => {
      const current = await repository.findRoleById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el rol.')
      if (current.isSystem) {
        throw new AppError('CONFLICT', 'No se puede eliminar un rol del sistema.')
      }
      const users = await repository.countRoleUsers(id)
      if (users > 0) {
        throw new AppError('CONFLICT', 'El rol tiene usuarios asignados.')
      }
      await repository.deleteRole(id)
      await recordAudit(audit, actor, 'rbac.role_deleted', id, {})
    },
    listRolePermissions: async (id: string) => {
      const role = await repository.findRoleById(id)
      if (role === undefined) throw new AppError('NOT_FOUND', 'No se encontró el rol.')
      return repository.listRolePermissions(id)
    },
    assignPermissions: async (id: string, permissionIds: string[], actor: Actor) => {
      const role = await repository.findRoleById(id)
      if (role === undefined) throw new AppError('NOT_FOUND', 'No se encontró el rol.')
      const found = await repository.findPermissionsByIds(permissionIds)
      if (found.length !== permissionIds.length) {
        throw new AppError('VALIDATION_ERROR', 'Uno o más permisos no existen.')
      }
      await repository.replaceRolePermissions(id, permissionIds)
      await recordAudit(audit, actor, 'rbac.role_permissions_updated', id, { permissionIds })
    },
    listPermissions: async (query: { q?: string; page: number; pageSize: number }) => {
      const { rows, total } = await repository.listPermissions({
        q: query.q,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return {
        items: rows.map(toPermission),
        meta: paginationMeta(query, total),
      }
    },
    getPermission: async (id: string) => {
      const row = await repository.findPermissionById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el permiso.')
      return toPermission(row)
    },
    createPermission: async (input: CreatePermissionInput, actor: Actor) => {
      const [resource, action] = input.key.split(':')
      if (resource === undefined || action === undefined) {
        throw new AppError('VALIDATION_ERROR', 'La clave debe usar recurso:acción.')
      }
      const existing = await repository.findPermissionByKey(input.key)
      if (existing !== undefined) {
        throw new AppError('CONFLICT', 'La clave del permiso ya existe.')
      }
      const row = await repository.createPermission({
        key: input.key,
        resource,
        action,
        description: input.description ?? null,
      })
      if (row === undefined) {
        throw new AppError('INTERNAL_ERROR', 'No se pudo crear el permiso.')
      }
      await recordAudit(audit, actor, 'rbac.permission_created', row.id, input)
      return toPermission(row)
    },
    updatePermission: async (id: string, input: UpdatePermissionInput, actor: Actor) => {
      const current = await repository.findPermissionById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el permiso.')
      if (current.key === 'system:all' && input.description === null) {
        throw new AppError('CONFLICT', 'No se puede vaciar la descripción del permiso global.')
      }
      const row = await repository.updatePermission(id, {
        ...(input.description === undefined ? {} : { description: input.description }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el permiso.')
      await recordAudit(audit, actor, 'rbac.permission_updated', id, input)
      return toPermission(row)
    },
    deletePermission: async (id: string, actor: Actor) => {
      const current = await repository.findPermissionById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el permiso.')
      if (current.key === 'system:all') {
        throw new AppError('CONFLICT', 'No se puede eliminar el permiso global.')
      }
      const usage = await repository.countPermissionUsage(id)
      if (usage > 0) {
        throw new AppError('CONFLICT', 'El permiso está asignado a uno o más roles.')
      }
      await repository.deletePermission(id)
      await recordAudit(audit, actor, 'rbac.permission_deleted', id, {})
    },
  }
}

function toRole(row: {
  id: string
  slug: string
  name: string
  description: string | null
  isSystem: boolean
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    isSystem: row.isSystem,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function toPermission(row: {
  id: string
  key: string
  resource: string
  action: string
  description: string | null
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: row.id,
    key: row.key,
    resource: row.resource,
    action: row.action,
    description: row.description,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

async function recordAudit(
  audit: AuditService,
  actor: Actor,
  action: string,
  entityId: string,
  after: Record<string, unknown>,
): Promise<void> {
  await audit.record({
    actorUserId: actor.userId,
    action,
    entityType: 'rbac',
    entityId,
    after,
    ipAddress: actor.ipAddress,
    userAgent: actor.userAgent,
    requestId: actor.requestId,
  })
}

export type RbacService = ReturnType<typeof createRbacService>
