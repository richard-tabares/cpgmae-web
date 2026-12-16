import type {
  CreateRedirectInput,
  Redirect,
  RedirectListQuery,
  UpdateRedirectInput,
} from '@cpgmae/contracts/content'
import type { AuditService } from '../auth/audit.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createRedirectsRepository } from './redirects.repository.js'

type RedirectsRepository = ReturnType<typeof createRedirectsRepository>
type RedirectRow = NonNullable<Awaited<ReturnType<RedirectsRepository['findById']>>>

export function normalizeInternalPath(path: string): string {
  if (path === '/') return path
  return path.replace(/\/+$/, '')
}

export function createRedirectsService({
  repository,
  audit,
}: {
  repository: RedirectsRepository
  audit: AuditService
}) {
  function toRedirect(row: RedirectRow): Redirect {
    return {
      id: row.id,
      fromPath: row.fromPath,
      toPath: row.toPath,
      statusCode: row.statusCode as Redirect['statusCode'],
      reason: row.reason,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt === null ? null : row.deletedAt.toISOString(),
    }
  }

  function normalizedDestination(path: string): string {
    return path.startsWith('/') ? normalizeInternalPath(path) : path
  }

  async function assertAvailable(fromPath: string, exceptId?: string) {
    if (fromPath.startsWith('//')) {
      throw new AppError('VALIDATION_ERROR', 'El origen debe ser una ruta interna.')
    }
    if (await repository.fromPathExists(fromPath, exceptId)) {
      throw new AppError('CONFLICT', 'El origen de la redirección ya está registrado.')
    }
    if (await repository.isRegisteredContentUrl(fromPath)) {
      throw new AppError('CONFLICT', 'El origen corresponde a una URL canónica de contenido.')
    }
  }

  async function assertNoCycle(fromPath: string, toPath: string) {
    const from = normalizeInternalPath(fromPath)
    const to = normalizedDestination(toPath)
    if (to === from) {
      throw new AppError('CONFLICT', 'La redirección no puede apuntar a sí misma.')
    }
    if (!to.startsWith('/')) return

    const visited = new Set<string>([from])
    let current = to
    while (current.startsWith('/')) {
      if (current === from) {
        throw new AppError('CONFLICT', 'La redirección generaría un ciclo.')
      }
      if (visited.has(current)) {
        throw new AppError('CONFLICT', 'La redirección generaría un ciclo.')
      }
      visited.add(current)
      const next = await repository.findActiveByFromPath(current)
      if (next === undefined) return
      current = normalizedDestination(next.toPath)
    }
  }

  return {
    resolve: async (path: string) => {
      const fromPath = normalizeInternalPath(path)
      const row = await repository.findActiveByFromPath(fromPath)
      if (row === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró una redirección activa.')
      }
      return {
        fromPath: row.fromPath,
        toPath: normalizedDestination(row.toPath),
        statusCode: row.statusCode as Redirect['statusCode'],
      }
    },
    list: async (query: RedirectListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toRedirect), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la redirección.')
      return toRedirect(row)
    },
    create: async (input: CreateRedirectInput, actor: Actor) => {
      const fromPath = normalizeInternalPath(input.fromPath)
      const toPath = normalizedDestination(input.toPath)
      await assertAvailable(fromPath)
      await assertNoCycle(fromPath, toPath)

      const row = await repository.create({
        fromPath,
        toPath,
        statusCode: input.statusCode,
        reason: input.reason ?? null,
      })
      if (row === undefined)
        throw new AppError('INTERNAL_ERROR', 'No se pudo crear la redirección.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'redirect.created',
        entityType: 'redirects',
        entityId: row.id,
        after: { fromPath, toPath },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toRedirect(row)
    },
    update: async (id: string, input: UpdateRedirectInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró la redirección.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'La redirección está eliminada.')
      }
      const nextFrom =
        input.fromPath === undefined ? current.fromPath : normalizeInternalPath(input.fromPath)
      const nextTo =
        input.toPath === undefined ? current.toPath : normalizedDestination(input.toPath)
      if (nextFrom !== current.fromPath) await assertAvailable(nextFrom, id)
      await assertNoCycle(nextFrom, nextTo)

      const row = await repository.update(id, {
        ...(input.fromPath === undefined ? {} : { fromPath: nextFrom }),
        ...(input.toPath === undefined ? {} : { toPath: nextTo }),
        ...(input.statusCode === undefined ? {} : { statusCode: input.statusCode }),
        ...(input.reason === undefined ? {} : { reason: input.reason }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la redirección.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'redirect.updated',
        entityType: 'redirects',
        entityId: id,
        after: { fromPath: row.fromPath, toPath: row.toPath },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toRedirect(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la redirección.')
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'redirect.deleted',
        entityType: 'redirects',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la redirección.')
      if (row.deletedAt === null) return toRedirect(row)

      await assertAvailable(row.fromPath, id)
      await assertNoCycle(row.fromPath, row.toPath)

      const restored = await repository.restore(id)
      if (restored === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró la redirección.')
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'redirect.restored',
        entityType: 'redirects',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toRedirect(restored)
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la redirección.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'redirect.purged',
        entityType: 'redirects',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type RedirectsService = ReturnType<typeof createRedirectsService>
