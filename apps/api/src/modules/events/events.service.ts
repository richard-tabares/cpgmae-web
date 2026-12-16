import type {
  CreateEventInput,
  Event,
  EventListQuery,
  PublicEventListQuery,
  UpdateEventInput,
} from '@cpgmae/contracts/content'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import type { Actor } from '../users/users.service.js'
import { richTextToPlainText, sanitizeRichText } from '../../core/content/sanitize.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createEventsRepository } from './events.repository.js'

type EventsRepository = ReturnType<typeof createEventsRepository>
type EventRow = NonNullable<Awaited<ReturnType<EventsRepository['findById']>>>

export function eventPath(slug: string): string {
  return `/eventos/${slug}`
}

export function createEventsService({
  repository,
  mediaService,
  audit,
}: {
  repository: EventsRepository
  mediaService: MediaService
  audit: AuditService
}) {
  function statusFor(row: EventRow): Event['status'] {
    const now = Date.now()
    const start = row.startAt.getTime()
    const end = row.endAt?.getTime() ?? start + (row.allDay ? 86_400_000 : 0)
    if (now < start) return 'upcoming'
    if (now < end) return 'ongoing'
    return 'past'
  }

  function toEvent(row: EventRow): Event {
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      descriptionHtml: row.descriptionHtml === null ? null : sanitizeRichText(row.descriptionHtml),
      descriptionText: row.descriptionText,
      startAt: row.startAt.toISOString(),
      endAt: row.endAt?.toISOString() ?? null,
      allDay: row.allDay,
      location: row.location,
      virtualUrl: row.virtualUrl,
      coverMediaId: row.coverMediaId,
      status: statusFor(row),
      url: eventPath(row.slug),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt === null ? null : row.deletedAt.toISOString(),
    }
  }

  function descriptionFor(html: string | null | undefined) {
    if (html === undefined) return undefined
    if (html === null) return { descriptionHtml: null, descriptionText: null }
    const sanitized = sanitizeRichText(html)
    const text = richTextToPlainText(sanitized)
    if (text.length === 0) {
      throw new AppError('VALIDATION_ERROR', 'La descripción del evento no puede estar vacía.')
    }
    return { descriptionHtml: sanitized, descriptionText: text }
  }

  function assertDates(startAt: Date, endAt: Date | null) {
    if (endAt !== null && endAt.getTime() < startAt.getTime()) {
      throw new AppError('VALIDATION_ERROR', 'La fecha de fin no puede ser anterior al inicio.')
    }
  }

  async function assertSlug(slug: string, exceptId?: string) {
    if (await repository.slugExists(slug, exceptId)) {
      throw new AppError('CONFLICT', 'El slug del evento ya existe.')
    }
  }

  async function assertUrlAvailable(url: string, contentId?: string) {
    if (await repository.isUrlReserved(url, contentId)) {
      throw new AppError('CONFLICT', 'La URL del evento ya está reservada.')
    }
  }

  async function assertCover(coverMediaId: string | null | undefined) {
    if (coverMediaId === undefined || coverMediaId === null) return
    const media = await mediaService.findById(coverMediaId)
    if (media === undefined || media.kind !== 'image') {
      throw new AppError('VALIDATION_ERROR', 'La portada debe ser una imagen existente.')
    }
    await mediaService.setVisibility(coverMediaId, 'public')
  }

  return {
    listAdmin: async (query: EventListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        period: query.period,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toEvent), meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicEventListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        period: query.period,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toEvent), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el evento.')
      return toEvent(row)
    },
    getBySlug: async (slug: string) => {
      const row = await repository.findBySlug(slug)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el evento.')
      return toEvent(row)
    },
    create: async (input: CreateEventInput, actor: Actor) => {
      const startAt = new Date(input.startAt)
      const endAt = input.endAt === undefined || input.endAt === null ? null : new Date(input.endAt)
      assertDates(startAt, endAt)
      await assertSlug(input.slug)
      await assertUrlAvailable(eventPath(input.slug))
      await assertCover(input.coverMediaId)
      const description = descriptionFor(input.descriptionHtml)

      const row = await repository.create({
        title: input.title,
        slug: input.slug,
        ...(description ?? {}),
        startAt,
        endAt,
        allDay: input.allDay,
        location: input.location ?? null,
        virtualUrl: input.virtualUrl ?? null,
        coverMediaId: input.coverMediaId ?? null,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el evento.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'event.created',
        entityType: 'events',
        entityId: row.id,
        after: { title: row.title, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toEvent(row)
    },
    update: async (id: string, input: UpdateEventInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el evento.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'El evento está eliminado; restáuralo antes de editarlo.')
      }
      const startAt = input.startAt === undefined ? current.startAt : new Date(input.startAt)
      const endAt =
        input.endAt === undefined
          ? current.endAt
          : input.endAt === null
            ? null
            : new Date(input.endAt)
      assertDates(startAt, endAt)

      if (input.slug !== undefined && input.slug !== current.slug) {
        await assertSlug(input.slug, id)
        await assertUrlAvailable(eventPath(input.slug), id)
      }
      if (input.coverMediaId !== undefined) await assertCover(input.coverMediaId)
      const description = descriptionFor(input.descriptionHtml)

      const row = await repository.update(id, {
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.slug === undefined ? {} : { slug: input.slug }),
        ...(description ?? {}),
        ...(input.startAt === undefined ? {} : { startAt }),
        ...(input.endAt === undefined ? {} : { endAt }),
        ...(input.allDay === undefined ? {} : { allDay: input.allDay }),
        ...(input.location === undefined ? {} : { location: input.location }),
        ...(input.virtualUrl === undefined ? {} : { virtualUrl: input.virtualUrl }),
        ...(input.coverMediaId === undefined ? {} : { coverMediaId: input.coverMediaId }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el evento.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'event.updated',
        entityType: 'events',
        entityId: id,
        after: { title: row.title, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toEvent(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el evento.')
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'event.deleted',
        entityType: 'events',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el evento.')
      if (row.deletedAt === null) return toEvent(row)
      await assertSlug(row.slug, id)
      await assertUrlAvailable(eventPath(row.slug), id)
      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró el evento.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'event.restored',
        entityType: 'events',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toEvent(restored)
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el evento.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id, eventPath(row.slug))
      await audit.record({
        actorUserId: actor.userId,
        action: 'event.purged',
        entityType: 'events',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type EventsService = ReturnType<typeof createEventsService>
