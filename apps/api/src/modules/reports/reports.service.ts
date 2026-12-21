import type {
  CreateReportInput,
  PublicReportListQuery,
  Report,
  ReportListQuery,
  UpdateReportInput,
} from '@cpgmae/contracts/mission'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createReportsRepository } from './reports.repository.js'

type ReportsRepository = ReturnType<typeof createReportsRepository>
type ReportRow = NonNullable<Awaited<ReturnType<ReportsRepository['findById']>>>

export function reportPath(slug: string): string {
  return `/planes-y-proyectos/informes/${slug}`
}

export function createReportsService({
  repository,
  mediaService,
  audit,
}: {
  repository: ReportsRepository
  mediaService: MediaService
  audit: AuditService
}) {
  function toReport(row: ReportRow): Report {
    return {
      id: row.id,
      type: row.type as Report['type'],
      title: row.title,
      period: row.period,
      year: row.year,
      publicationDate: row.publicationDate,
      mediaId: row.mediaId,
      slug: row.slug,
      url: reportPath(row.slug),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt?.toISOString() ?? null,
    }
  }

  async function assertSlug(slug: string, exceptId?: string) {
    if (await repository.slugExists(slug, exceptId)) {
      throw new AppError('CONFLICT', 'El slug del informe ya existe.')
    }
    if (await repository.isUrlReserved(reportPath(slug), exceptId)) {
      throw new AppError('CONFLICT', 'La URL del informe ya está reservada.')
    }
  }

  async function assertMedia(mediaId: string | null | undefined) {
    if (mediaId == null) return
    const media = await mediaService.findById(mediaId)
    if (media === undefined || media.kind !== 'document') {
      throw new AppError('VALIDATION_ERROR', 'El medio del informe debe ser un documento válido.')
    }
    await mediaService.setVisibility(mediaId, 'public')
  }

  return {
    listAdmin: async (query: ReportListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        type: query.type,
        period: query.period,
        year: query.year,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toReport), meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicReportListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        type: query.type,
        period: query.period,
        year: query.year,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toReport), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el informe.')
      return toReport(row)
    },
    getBySlug: async (slug: string) => {
      const row = await repository.findBySlug(slug)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el informe.')
      return toReport(row)
    },
    create: async (input: CreateReportInput, actor: Actor) => {
      await assertSlug(input.slug)
      await assertMedia(input.mediaId)
      const row = await repository.create({
        type: input.type,
        title: input.title,
        period: input.period ?? null,
        year: input.year,
        publicationDate: input.publicationDate,
        mediaId: input.mediaId ?? null,
        slug: input.slug,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el informe.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'report.created',
        entityType: 'reports',
        entityId: row.id,
        after: { title: row.title, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toReport(row)
    },
    update: async (id: string, input: UpdateReportInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el informe.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'El informe está eliminado; restáuralo antes de editarlo.')
      }
      const nextSlug = input.slug ?? current.slug
      if (nextSlug !== current.slug) await assertSlug(nextSlug, id)
      if (input.mediaId !== undefined) await assertMedia(input.mediaId)
      const row = await repository.update(id, {
        ...(input.type === undefined ? {} : { type: input.type }),
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.period === undefined ? {} : { period: input.period }),
        ...(input.year === undefined ? {} : { year: input.year }),
        ...(input.publicationDate === undefined ? {} : { publicationDate: input.publicationDate }),
        ...(input.mediaId === undefined ? {} : { mediaId: input.mediaId }),
        ...(input.slug === undefined ? {} : { slug: input.slug }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el informe.')
      if (nextSlug !== current.slug) {
        await repository.createRedirect(reportPath(current.slug), reportPath(nextSlug))
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'report.updated',
        entityType: 'reports',
        entityId: id,
        after: { title: row.title, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toReport(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el informe.')
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'report.deleted',
        entityType: 'reports',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el informe.')
      if (row.deletedAt === null) return toReport(row)
      if (await repository.slugExists(row.slug, id)) {
        throw new AppError('CONFLICT', 'La URL del informe fue reasignada.')
      }
      if (await repository.isUrlReserved(reportPath(row.slug), id)) {
        throw new AppError('CONFLICT', 'La URL del informe fue reasignada.')
      }
      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró el informe.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'report.restored',
        entityType: 'reports',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toReport(restored)
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el informe.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id, reportPath(row.slug))
      await audit.record({
        actorUserId: actor.userId,
        action: 'report.purged',
        entityType: 'reports',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type ReportsService = ReturnType<typeof createReportsService>
