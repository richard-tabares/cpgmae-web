import type {
  CreateDirectoryEntryInput,
  DirectoryEntry,
  DirectoryEntryListQuery,
  PublicDirectoryEntryListQuery,
  ReorderDirectoryEntriesInput,
  UpdateDirectoryEntryInput,
} from '@cpgmae/contracts/content'
import type { AuditService } from '../auth/audit.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createDirectoriesRepository } from './directories.repository.js'

type DirectoriesRepository = ReturnType<typeof createDirectoriesRepository>
type DirectoryRow = NonNullable<Awaited<ReturnType<DirectoriesRepository['findById']>>>

function normalizeAddress(value: string | null | undefined): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null) return null
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

export function createDirectoriesService({
  repository,
  audit,
}: {
  repository: DirectoriesRepository
  audit: AuditService
}) {
  function toEntry(row: DirectoryRow): DirectoryEntry {
    return {
      id: row.id,
      dependency: row.dependency,
      name: row.name,
      address: row.address,
      phone: row.phone,
      email: row.email,
      position: row.position,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt === null ? null : row.deletedAt.toISOString(),
    }
  }

  return {
    listAdmin: async (query: DirectoryEntryListQuery) => {
      const { rows, total } = await repository.list({
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toEntry), meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicDirectoryEntryListQuery) => {
      const { rows, total } = await repository.list({
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toEntry), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el registro del directorio.')
      return toEntry(row)
    },
    create: async (input: CreateDirectoryEntryInput, actor: Actor) => {
      const position =
        input.position === undefined ? (await repository.maxPosition()) + 1 : input.position
      const row = await repository.create({
        dependency: input.dependency,
        name: input.name,
        address: normalizeAddress(input.address) ?? null,
        phone: input.phone,
        email: input.email,
        position,
      })
      if (row === undefined) {
        throw new AppError('INTERNAL_ERROR', 'No se pudo crear el registro del directorio.')
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'directory_entry.created',
        entityType: 'directory_entries',
        entityId: row.id,
        after: {
          dependency: row.dependency,
          name: row.name,
          position: row.position,
        },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toEntry(row)
    },
    update: async (id: string, input: UpdateDirectoryEntryInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el registro del directorio.')
      }
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'El registro del directorio está retirado.')
      }
      const address = normalizeAddress(input.address)
      const row = await repository.update(id, {
        ...(input.dependency === undefined ? {} : { dependency: input.dependency }),
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(address === undefined ? {} : { address }),
        ...(input.phone === undefined ? {} : { phone: input.phone }),
        ...(input.email === undefined ? {} : { email: input.email }),
        ...(input.position === undefined ? {} : { position: input.position }),
      })
      if (row === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el registro del directorio.')
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'directory_entry.updated',
        entityType: 'directory_entries',
        entityId: id,
        after: {
          dependency: row.dependency,
          name: row.name,
          position: row.position,
        },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toEntry(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el registro del directorio.')
      }
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'directory_entry.deleted',
        entityType: 'directory_entries',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el registro del directorio.')
      }
      if (row.deletedAt === null) return toEntry(row)

      const restored = await repository.restore(id)
      if (restored === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el registro del directorio.')
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'directory_entry.restored',
        entityType: 'directory_entries',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toEntry(restored)
    },
    reorder: async (input: ReorderDirectoryEntriesInput, actor: Actor) => {
      if (new Set(input.items.map((item) => item.id)).size !== input.items.length) {
        throw new AppError(
          'VALIDATION_ERROR',
          'No se pueden repetir registros del directorio en el orden.',
        )
      }
      for (const entry of input.items) {
        const row = await repository.findById(entry.id)
        if (row === undefined) {
          throw new AppError('NOT_FOUND', 'No se encontró el registro del directorio.')
        }
        if (row.deletedAt !== null) {
          throw new AppError('VALIDATION_ERROR', 'Un registro del directorio está retirado.')
        }
      }
      await repository.reorder(input.items)
      await audit.record({
        actorUserId: actor.userId,
        action: 'directory_entry.reordered',
        entityType: 'directory_entries',
        entityId: 'bulk',
        after: { items: input.items },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type DirectoriesService = ReturnType<typeof createDirectoriesService>
