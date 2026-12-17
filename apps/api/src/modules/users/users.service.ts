import type { CreateUserInput, UpdateUserInput, User } from '@cpgmae/contracts/users'
import type { AuditService } from '../auth/audit.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { UserRoleLink, createUsersRepository } from './users.repository.js'

type UsersRepository = ReturnType<typeof createUsersRepository>

export type CreateAuthUserInput = {
  name: string
  email: string
  password: string
}

export type UsersServiceOptions = {
  repository: UsersRepository
  audit: AuditService
  createAuthUser: (input: CreateAuthUserInput) => Promise<{ id: string }>
  requestPasswordReset: (email: string) => Promise<void>
}

export type Actor = {
  userId: string
  ipAddress?: string | null
  userAgent?: string | null
  requestId?: string | null
}

export function createUsersService({
  repository,
  audit,
  createAuthUser,
  requestPasswordReset,
}: UsersServiceOptions) {
  function toUser(
    row: NonNullable<Awaited<ReturnType<UsersRepository['findById']>>>,
    links: UserRoleLink[],
  ): User {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      emailVerified: row.emailVerified,
      twoFactorEnabled: row.twoFactorEnabled,
      mustChangePassword: row.mustChangePassword,
      isActive: row.isActive,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      roles: links
        .filter((link) => link.userId === row.id)
        .map((link) => ({ id: link.roleId, slug: link.slug, name: link.name })),
    }
  }

  async function getById(id: string): Promise<User> {
    const row = await repository.findById(id)
    if (row === undefined || row.deletedAt != null) {
      throw new AppError('NOT_FOUND', 'No se encontró el usuario.')
    }
    const links = await repository.roleLinks([id])
    return toUser(row, links)
  }

  return {
    list: async (query: { q?: string; isActive?: boolean; page: number; pageSize: number }) => {
      const { rows, total, links } = await repository.list({
        q: query.q,
        isActive: query.isActive,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })

      return {
        items: rows.map((row) => toUser(row, links)),
        meta: paginationMeta(query, total),
      }
    },
    getById,
    create: async (input: CreateUserInput, actor: Actor) => {
      const email = input.email.trim().toLowerCase()
      const existing = await repository.findByEmail(email)
      if (existing !== undefined) {
        throw new AppError('CONFLICT', 'El correo ya está registrado.')
      }

      const created = await createAuthUser({
        name: input.name.trim(),
        email,
        password: input.password,
      })

      await repository.update(created.id, {
        emailVerified: true,
        mustChangePassword: true,
        isActive: true,
      })
      await repository.deleteSessions(created.id)

      if (input.roleIds.length > 0) {
        await ensureRolesExist(repository, input.roleIds)
        await repository.replaceRoles(created.id, input.roleIds, actor.userId)
      }

      await recordAudit(audit, actor, 'user.created', created.id, {
        email,
        roleIds: input.roleIds,
      })

      return { user: await getById(created.id), temporaryPassword: input.password }
    },
    update: async (id: string, input: UpdateUserInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined || current.deletedAt != null) {
        throw new AppError('NOT_FOUND', 'No se encontró el usuario.')
      }

      if (input.isActive === false && id === actor.userId) {
        throw new AppError('CONFLICT', 'No puedes desactivar tu propia cuenta.')
      }

      if (input.isActive === false) {
        await assertNotLastAdmin(repository, id)
      }

      const updated = await repository.update(id, {
        ...(input.name === undefined ? {} : { name: input.name.trim() }),
        ...(input.isActive === undefined ? {} : { isActive: input.isActive }),
      })

      if (updated === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el usuario.')
      }

      if (input.isActive === false) {
        await repository.deleteSessions(id)
      }

      await recordAudit(audit, actor, 'user.updated', id, {
        ...(input.name === undefined ? {} : { name: input.name.trim() }),
        ...(input.isActive === undefined ? {} : { isActive: input.isActive }),
      })

      return getById(id)
    },
    deactivate: async (id: string, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined || current.deletedAt != null) {
        throw new AppError('NOT_FOUND', 'No se encontró el usuario.')
      }
      if (id === actor.userId) {
        throw new AppError('CONFLICT', 'No puedes desactivar tu propia cuenta.')
      }
      await assertNotLastAdmin(repository, id)
      const updated = await repository.update(id, { isActive: false })
      if (updated === undefined) throw new AppError('NOT_FOUND', 'No se encontró el usuario.')
      await repository.deleteSessions(id)
      await recordAudit(audit, actor, 'user.deactivated', id, { isActive: false })
      return getById(id)
    },
    reactivate: async (id: string, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined || current.deletedAt != null) {
        throw new AppError('NOT_FOUND', 'No se encontró el usuario.')
      }
      const updated = await repository.update(id, { isActive: true })
      if (updated === undefined) throw new AppError('NOT_FOUND', 'No se encontró el usuario.')
      await recordAudit(audit, actor, 'user.reactivated', id, { isActive: true })
      return getById(id)
    },
    remove: async (id: string, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined || current.deletedAt != null) {
        throw new AppError('NOT_FOUND', 'No se encontró el usuario.')
      }
      if (id === actor.userId) {
        throw new AppError('CONFLICT', 'No puedes eliminar tu propia cuenta.')
      }
      const links = await repository.roleLinks([id])
      if (links.some((link) => link.slug === 'admin')) {
        throw new AppError('CONFLICT', 'No se puede eliminar a un usuario administrador.')
      }
      const deleted = await repository.softDelete(id)
      if (deleted === undefined) throw new AppError('NOT_FOUND', 'No se encontró el usuario.')
      await recordAudit(audit, actor, 'user.deleted', id, { deleted: true })
    },
    assignRoles: async (id: string, roleIds: string[], actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined || current.deletedAt != null) {
        throw new AppError('NOT_FOUND', 'No se encontró el usuario.')
      }

      await ensureRolesExist(repository, roleIds)

      const currentLinks = await repository.roleLinks([id])
      const isCurrentlyAdmin = currentLinks.some((link) => link.slug === 'admin')
      const willBeAdmin = await rolesIncludeAdmin(repository, roleIds)

      if (isCurrentlyAdmin && !willBeAdmin) {
        const activeAdmins = await repository.countActiveAdmins()
        if (activeAdmins <= 1) {
          throw new AppError('CONFLICT', 'No puedes quitar el rol al último administrador.')
        }
      }

      await repository.replaceRoles(id, roleIds, actor.userId)
      await recordAudit(audit, actor, 'user.roles_updated', id, { roleIds })
      return getById(id)
    },
    requestPasswordReset: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined || row.deletedAt != null) {
        throw new AppError('NOT_FOUND', 'No se encontró el usuario.')
      }
      await requestPasswordReset(row.email)
      await recordAudit(audit, actor, 'user.password_reset_requested', id, {})
    },
  }
}

async function assertNotLastAdmin(repository: UsersRepository, userId: string): Promise<void> {
  const links = await repository.roleLinks([userId])
  if (!links.some((link) => link.slug === 'admin')) return
  const activeAdmins = await repository.countActiveAdmins()
  if (activeAdmins <= 1) {
    throw new AppError('CONFLICT', 'No puedes desactivar al último administrador.')
  }
}

async function ensureRolesExist(repository: UsersRepository, roleIds: string[]): Promise<void> {
  if (roleIds.length === 0) return
  const rows = await repository.findRoleIds(roleIds)
  if (rows.length !== roleIds.length) {
    throw new AppError('VALIDATION_ERROR', 'Uno o más roles no existen.')
  }
}

async function rolesIncludeAdmin(repository: UsersRepository, roleIds: string[]): Promise<boolean> {
  if (roleIds.length === 0) return false
  const rows = await repository.findRoleIds(roleIds)
  return rows.some((role) => role.slug === 'admin')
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
    entityType: 'users',
    entityId,
    after,
    ipAddress: actor.ipAddress,
    userAgent: actor.userAgent,
    requestId: actor.requestId,
  })
}

export type UsersService = ReturnType<typeof createUsersService>
