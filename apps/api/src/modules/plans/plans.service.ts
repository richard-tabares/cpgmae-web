import type {
  CreatePlanInput,
  Plan,
  PlanListQuery,
  PublicPlanListQuery,
  UpdatePlanInput,
} from '@cpgmae/contracts/mission'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createPlansRepository } from './plans.repository.js'

type PlansRepository = ReturnType<typeof createPlansRepository>
type PlanRow = NonNullable<Awaited<ReturnType<PlansRepository['findById']>>>

export function planPath(slug: string): string {
  return `/planes-y-proyectos/planes/${slug}`
}

export function createPlansService({
  repository,
  mediaService,
  audit,
}: {
  repository: PlansRepository
  mediaService: MediaService
  audit: AuditService
}) {
  function toPlan(row: PlanRow): Plan {
    return {
      id: row.id,
      type: row.type as Plan['type'],
      name: row.name,
      period: row.period,
      year: row.year,
      validityStart: row.validityStart,
      validityEnd: row.validityEnd,
      mediaId: row.mediaId,
      slug: row.slug,
      url: planPath(row.slug),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt?.toISOString() ?? null,
    }
  }

  function assertDates(start: string | null | undefined, end: string | null | undefined) {
    if (start != null && end != null && end < start) {
      throw new AppError('VALIDATION_ERROR', 'La vigencia final debe ser posterior al inicio.')
    }
  }

  async function assertSlug(slug: string, exceptId?: string) {
    if (await repository.slugExists(slug, exceptId)) {
      throw new AppError('CONFLICT', 'El slug del plan ya existe.')
    }
    if (await repository.isUrlReserved(planPath(slug), exceptId)) {
      throw new AppError('CONFLICT', 'La URL del plan ya está reservada.')
    }
  }

  async function assertMedia(mediaId: string | null | undefined) {
    if (mediaId == null) return
    const media = await mediaService.findById(mediaId)
    if (media === undefined || media.kind !== 'document') {
      throw new AppError('VALIDATION_ERROR', 'El medio del plan debe ser un documento válido.')
    }
    await mediaService.setVisibility(mediaId, 'public')
  }

  return {
    listAdmin: async (query: PlanListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        type: query.type,
        period: query.period,
        year: query.year,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toPlan), meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicPlanListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        type: query.type,
        period: query.period,
        year: query.year,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toPlan), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el plan.')
      return toPlan(row)
    },
    getBySlug: async (slug: string) => {
      const row = await repository.findBySlug(slug)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el plan.')
      return toPlan(row)
    },
    create: async (input: CreatePlanInput, actor: Actor) => {
      assertDates(input.validityStart, input.validityEnd)
      await assertSlug(input.slug)
      await assertMedia(input.mediaId)
      const row = await repository.create({
        type: input.type,
        name: input.name,
        period: input.period,
        year: input.year,
        validityStart: input.validityStart ?? null,
        validityEnd: input.validityEnd ?? null,
        mediaId: input.mediaId ?? null,
        slug: input.slug,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el plan.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'plan.created',
        entityType: 'plans',
        entityId: row.id,
        after: { name: row.name, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toPlan(row)
    },
    update: async (id: string, input: UpdatePlanInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el plan.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'El plan está eliminado; restáuralo antes de editarlo.')
      }
      const nextSlug = input.slug ?? current.slug
      if (nextSlug !== current.slug) await assertSlug(nextSlug, id)
      assertDates(
        input.validityStart === undefined ? current.validityStart : input.validityStart,
        input.validityEnd === undefined ? current.validityEnd : input.validityEnd,
      )
      if (input.mediaId !== undefined) await assertMedia(input.mediaId)
      const row = await repository.update(id, {
        ...(input.type === undefined ? {} : { type: input.type }),
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.period === undefined ? {} : { period: input.period }),
        ...(input.year === undefined ? {} : { year: input.year }),
        ...(input.validityStart === undefined ? {} : { validityStart: input.validityStart }),
        ...(input.validityEnd === undefined ? {} : { validityEnd: input.validityEnd }),
        ...(input.mediaId === undefined ? {} : { mediaId: input.mediaId }),
        ...(input.slug === undefined ? {} : { slug: input.slug }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el plan.')
      if (nextSlug !== current.slug) {
        await repository.createRedirect(planPath(current.slug), planPath(nextSlug))
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'plan.updated',
        entityType: 'plans',
        entityId: id,
        after: { name: row.name, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toPlan(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el plan.')
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'plan.deleted',
        entityType: 'plans',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el plan.')
      if (row.deletedAt === null) return toPlan(row)
      if (await repository.slugExists(row.slug, id)) {
        throw new AppError('CONFLICT', 'La URL del plan fue reasignada.')
      }
      if (await repository.isUrlReserved(planPath(row.slug), id)) {
        throw new AppError('CONFLICT', 'La URL del plan fue reasignada.')
      }
      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró el plan.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'plan.restored',
        entityType: 'plans',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toPlan(restored)
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el plan.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id, planPath(row.slug))
      await audit.record({
        actorUserId: actor.userId,
        action: 'plan.purged',
        entityType: 'plans',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type PlansService = ReturnType<typeof createPlansService>
