import type {
  CreateProjectInput,
  Project,
  ProjectListQuery,
  PublicProjectListQuery,
  UpdateProjectInput,
} from '@cpgmae/contracts/mission'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import type { Actor } from '../users/users.service.js'
import { richTextToPlainText, sanitizeRichText } from '../../core/content/sanitize.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createProjectsRepository } from './projects.repository.js'

type ProjectsRepository = ReturnType<typeof createProjectsRepository>
type ProjectRow = NonNullable<Awaited<ReturnType<ProjectsRepository['findById']>>>

export function projectPath(slug: string): string {
  return `/planes-y-proyectos/proyectos/${slug}`
}

export function createProjectsService({
  repository,
  mediaService,
  audit,
}: {
  repository: ProjectsRepository
  mediaService: MediaService
  audit: AuditService
}) {
  function toProject(row: ProjectRow): Project {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      descriptionHtml: row.descriptionHtml === null ? null : sanitizeRichText(row.descriptionHtml),
      descriptionText: row.descriptionText,
      status: row.status as Project['status'],
      year: row.year,
      startDate: row.startDate,
      endDate: row.endDate,
      budget: row.budget,
      mediaId: row.mediaId,
      url: projectPath(row.slug),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt?.toISOString() ?? null,
    }
  }

  function descriptionFor(html: string | null | undefined) {
    if (html === undefined) return undefined
    if (html === null) return { descriptionHtml: null, descriptionText: null }
    const sanitized = sanitizeRichText(html)
    const text = richTextToPlainText(sanitized)
    if (text.length === 0) {
      throw new AppError('VALIDATION_ERROR', 'La descripción del proyecto no puede estar vacía.')
    }
    return { descriptionHtml: sanitized, descriptionText: text }
  }

  function assertDates(start: string | null | undefined, end: string | null | undefined) {
    if (start != null && end != null && end < start) {
      throw new AppError('VALIDATION_ERROR', 'La fecha fin no puede ser anterior al inicio.')
    }
  }

  async function assertSlug(slug: string, exceptId?: string) {
    if (await repository.slugExists(slug, exceptId)) {
      throw new AppError('CONFLICT', 'El slug del proyecto ya existe.')
    }
    if (await repository.isUrlReserved(projectPath(slug), exceptId)) {
      throw new AppError('CONFLICT', 'La URL del proyecto ya está reservada.')
    }
  }

  async function assertMedia(mediaId: string | null | undefined) {
    if (mediaId == null) return
    const media = await mediaService.findById(mediaId)
    if (media === undefined || media.kind !== 'document') {
      throw new AppError('VALIDATION_ERROR', 'El medio del proyecto debe ser un documento válido.')
    }
    await mediaService.setVisibility(mediaId, 'public')
  }

  return {
    listAdmin: async (query: ProjectListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        status: query.status,
        year: query.year,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toProject), meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicProjectListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        status: query.status,
        year: query.year,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toProject), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el proyecto.')
      return toProject(row)
    },
    getBySlug: async (slug: string) => {
      const row = await repository.findBySlug(slug)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el proyecto.')
      return toProject(row)
    },
    create: async (input: CreateProjectInput, actor: Actor) => {
      assertDates(input.startDate, input.endDate)
      await assertSlug(input.slug)
      await assertMedia(input.mediaId)
      const description = descriptionFor(input.descriptionHtml)
      const row = await repository.create({
        name: input.name,
        slug: input.slug,
        status: input.status,
        year: input.year,
        startDate: input.startDate ?? null,
        endDate: input.endDate ?? null,
        budget: input.budget ?? null,
        mediaId: input.mediaId ?? null,
        ...(description ?? {}),
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el proyecto.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'project.created',
        entityType: 'projects',
        entityId: row.id,
        after: { name: row.name, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toProject(row)
    },
    update: async (id: string, input: UpdateProjectInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el proyecto.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'El proyecto está eliminado; restáuralo antes de editarlo.')
      }
      const nextSlug = input.slug ?? current.slug
      if (nextSlug !== current.slug) await assertSlug(nextSlug, id)
      assertDates(
        input.startDate === undefined ? current.startDate : input.startDate,
        input.endDate === undefined ? current.endDate : input.endDate,
      )
      if (input.mediaId !== undefined) await assertMedia(input.mediaId)
      const description = descriptionFor(input.descriptionHtml)
      const row = await repository.update(id, {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.status === undefined ? {} : { status: input.status }),
        ...(input.year === undefined ? {} : { year: input.year }),
        ...(input.startDate === undefined ? {} : { startDate: input.startDate }),
        ...(input.endDate === undefined ? {} : { endDate: input.endDate }),
        ...(input.budget === undefined ? {} : { budget: input.budget }),
        ...(input.mediaId === undefined ? {} : { mediaId: input.mediaId }),
        ...(input.slug === undefined ? {} : { slug: input.slug }),
        ...(description ?? {}),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el proyecto.')
      if (nextSlug !== current.slug) {
        await repository.createRedirect(projectPath(current.slug), projectPath(nextSlug))
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'project.updated',
        entityType: 'projects',
        entityId: id,
        after: { name: row.name, slug: row.slug, status: row.status },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toProject(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el proyecto.')
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'project.deleted',
        entityType: 'projects',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el proyecto.')
      if (row.deletedAt === null) return toProject(row)
      if (await repository.slugExists(row.slug, id)) {
        throw new AppError('CONFLICT', 'La URL del proyecto fue reasignada.')
      }
      if (await repository.isUrlReserved(projectPath(row.slug), id)) {
        throw new AppError('CONFLICT', 'La URL del proyecto fue reasignada.')
      }
      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró el proyecto.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'project.restored',
        entityType: 'projects',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toProject(restored)
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el proyecto.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id, projectPath(row.slug))
      await audit.record({
        actorUserId: actor.userId,
        action: 'project.purged',
        entityType: 'projects',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type ProjectsService = ReturnType<typeof createProjectsService>
