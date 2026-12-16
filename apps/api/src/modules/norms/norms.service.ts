import type {
  CreateNormInput,
  CreateNormProjectInput,
  CreatePublicNormCommentInput,
  ModerateNormCommentInput,
  Norm,
  NormComment,
  NormCommentListQuery,
  NormListQuery,
  PublicNormComments,
  PublicNormListQuery,
  PublicNormProjectListQuery,
  PublicNormProjectSummary,
  UpdateNormInput,
} from '@cpgmae/contracts/mission'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createNormsRepository } from './norms.repository.js'

type NormsRepository = ReturnType<typeof createNormsRepository>
type NormRow = NonNullable<Awaited<ReturnType<NormsRepository['findById']>>>
type CommentRow = NonNullable<Awaited<ReturnType<NormsRepository['findCommentById']>>>

export function normPath(slug: string): string {
  return `/normatividad/${slug}`
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function createNormsService({
  repository,
  mediaService,
  audit,
}: {
  repository: NormsRepository
  mediaService: MediaService
  audit: AuditService
}) {
  function toNorm(row: NormRow): Norm {
    return {
      id: row.id,
      type: row.type as Norm['type'],
      number: row.number,
      year: row.year,
      issuingEntity: row.issuingEntity,
      epigraph: row.epigraph,
      summary: row.summary,
      validityStatus: row.validityStatus as Norm['validityStatus'],
      publicationDate: row.publicationDate,
      officialUrl: row.officialUrl,
      mediaId: row.mediaId,
      slug: row.slug,
      url: normPath(row.slug),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt?.toISOString() ?? null,
    }
  }

  function toComment(row: CommentRow): NormComment {
    return {
      id: row.id,
      normId: row.normId,
      parentId: row.parentId,
      commentType: row.commentType as NormComment['commentType'],
      title: row.title,
      authorName: row.authorName,
      authorEmail: row.authorEmail,
      body: row.body,
      status: row.status as NormComment['status'],
      moderatedBy: row.moderatedBy,
      moderatedAt: row.moderatedAt?.toISOString() ?? null,
      commentPeriodStart: row.commentPeriodStart,
      commentPeriodEnd: row.commentPeriodEnd,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  async function assertMedia(mediaId: string | null | undefined) {
    if (mediaId === undefined || mediaId === null) return
    const media = await mediaService.findById(mediaId)
    if (media === undefined || media.kind !== 'document') {
      throw new AppError('VALIDATION_ERROR', 'El medio debe ser un documento válido.')
    }
    await mediaService.setVisibility(media.id, 'public')
  }

  async function assertSlugAvailable(slug: string, exceptId?: string) {
    if (await repository.slugExists(slug, exceptId)) {
      throw new AppError('CONFLICT', 'El slug de la norma ya existe.')
    }
    if (await repository.isUrlReserved(normPath(slug), exceptId)) {
      throw new AppError('CONFLICT', 'La URL ya está reservada.')
    }
  }

  async function assertUnique(type: string, number: string, year: number, exceptId?: string) {
    if (await repository.normExists(type, number, year, exceptId)) {
      throw new AppError('CONFLICT', 'La norma ya existe por tipo, número y año.')
    }
  }

  function assertPeriod(start: string, end: string) {
    if (end < start) {
      throw new AppError('VALIDATION_ERROR', 'El fin del periodo debe ser posterior al inicio.')
    }
  }

  function assertOpen(start: string | null, end: string | null) {
    if (start === null || end === null) {
      throw new AppError('CONFLICT', 'El proyecto no tiene un periodo de comentarios abierto.')
    }
    const now = today()
    if (now < start || now > end) {
      throw new AppError('CONFLICT', 'El periodo de comentarios está cerrado.')
    }
  }

  return {
    listAdmin: async (query: NormListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        type: query.type,
        year: query.year,
        validityStatus: query.validityStatus,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toNorm), meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicNormListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        type: query.type,
        year: query.year,
        validityStatus: query.validityStatus,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toNorm), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la norma.')
      return toNorm(row)
    },
    getBySlug: async (slug: string) => {
      const row = await repository.findBySlug(slug)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la norma.')
      return toNorm(row)
    },
    create: async (input: CreateNormInput, actor: Actor) => {
      await assertUnique(input.type, input.number, input.year)
      await assertSlugAvailable(input.slug)
      if (input.officialUrl === undefined && (input.mediaId === undefined || input.mediaId === null)) {
        throw new AppError(
          'VALIDATION_ERROR',
          'Agrega un enlace oficial o un archivo descargable.',
        )
      }
      await assertMedia(input.mediaId)
      const row = await repository.create({
        type: input.type,
        number: input.number,
        year: input.year,
        issuingEntity: input.issuingEntity,
        epigraph: input.epigraph,
        summary: input.summary ?? null,
        validityStatus: input.validityStatus ?? 'vigente',
        publicationDate: input.publicationDate,
        officialUrl: input.officialUrl ?? null,
        mediaId: input.mediaId ?? null,
        slug: input.slug,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear la norma.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'norm.created',
        entityType: 'norms',
        entityId: row.id,
        after: { type: row.type, number: row.number, year: row.year, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toNorm(row)
    },
    update: async (id: string, input: UpdateNormInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró la norma.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'La norma está eliminada; restáurala antes de editarla.')
      }
      const nextType = input.type ?? current.type
      const nextNumber = input.number ?? current.number
      const nextYear = input.year ?? current.year
      if (nextType !== current.type || nextNumber !== current.number || nextYear !== current.year) {
        await assertUnique(nextType, nextNumber, nextYear, id)
      }
      const nextSlug = input.slug ?? current.slug
      if (nextSlug !== current.slug) await assertSlugAvailable(nextSlug, id)
      await assertMedia(input.mediaId)

      const row = await repository.update(id, {
        ...(input.type === undefined ? {} : { type: input.type }),
        ...(input.number === undefined ? {} : { number: input.number }),
        ...(input.year === undefined ? {} : { year: input.year }),
        ...(input.issuingEntity === undefined ? {} : { issuingEntity: input.issuingEntity }),
        ...(input.epigraph === undefined ? {} : { epigraph: input.epigraph }),
        ...(input.summary === undefined ? {} : { summary: input.summary }),
        ...(input.validityStatus === undefined ? {} : { validityStatus: input.validityStatus }),
        ...(input.publicationDate === undefined ? {} : { publicationDate: input.publicationDate }),
        ...(input.officialUrl === undefined ? {} : { officialUrl: input.officialUrl }),
        ...(input.mediaId === undefined ? {} : { mediaId: input.mediaId }),
        ...(input.slug === undefined ? {} : { slug: input.slug }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la norma.')
      if (nextSlug !== current.slug) {
        await repository.createRedirect(normPath(current.slug), normPath(nextSlug))
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'norm.updated',
        entityType: 'norms',
        entityId: id,
        after: { slug: row.slug, validityStatus: row.validityStatus },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toNorm(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la norma.')
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'norm.deleted',
        entityType: 'norms',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la norma.')
      if (row.deletedAt === null) return toNorm(row)
      if (await repository.slugExists(row.slug, id)) {
        throw new AppError('CONFLICT', 'La URL de la norma fue reasignada.')
      }
      if (await repository.isUrlReserved(normPath(row.slug), id)) {
        throw new AppError('CONFLICT', 'La URL de la norma fue reasignada.')
      }
      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró la norma.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'norm.restored',
        entityType: 'norms',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toNorm(restored)
    },
    listComments: async (query: NormCommentListQuery) => {
      const { rows, total } = await repository.listComments({
        normId: query.normId,
        status: query.status,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toComment), meta: paginationMeta(query, total) }
    },
    createProject: async (input: CreateNormProjectInput, actor: Actor) => {
      assertPeriod(input.commentPeriodStart, input.commentPeriodEnd)
      const norm = await repository.findById(input.normId)
      if (norm === undefined || norm.deletedAt !== null) {
        throw new AppError('VALIDATION_ERROR', 'La norma asociada no existe.')
      }
      const row = await repository.createComment({
        normId: input.normId,
        commentType: 'proyecto_normativo',
        title: input.title,
        body: input.body,
        status: 'aprobado',
        commentPeriodStart: input.commentPeriodStart,
        commentPeriodEnd: input.commentPeriodEnd,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el proyecto.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'norm_project.created',
        entityType: 'norm_comments',
        entityId: row.id,
        after: { normId: row.normId, title: row.title },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toComment(row)
    },
    createPublicComment: async (input: CreatePublicNormCommentInput) => {
      const parent = await repository.findCommentById(input.parentId)
      if (
        parent === undefined ||
        parent.deletedAt !== null ||
        parent.commentType !== 'proyecto_normativo' ||
        parent.status === 'rechazado'
      ) {
        throw new AppError('NOT_FOUND', 'No se encontró el proyecto normativo.')
      }
      assertOpen(parent.commentPeriodStart, parent.commentPeriodEnd)
      const row = await repository.createComment({
        normId: parent.normId,
        parentId: parent.id,
        commentType: 'comentario',
        authorName: input.authorName,
        authorEmail: input.authorEmail,
        body: input.body,
        status: 'pendiente',
        commentPeriodStart: parent.commentPeriodStart,
        commentPeriodEnd: parent.commentPeriodEnd,
      })
      if (row === undefined)
        throw new AppError('INTERNAL_ERROR', 'No se pudo registrar el comentario.')
      return {
        id: row.id,
        parentId: row.parentId,
        authorName: row.authorName,
        body: row.body,
        createdAt: row.createdAt.toISOString(),
      }
    },
    moderate: async (id: string, input: ModerateNormCommentInput, actor: Actor) => {
      const current = await repository.findCommentById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el comentario.')
      if (current.commentType !== 'comentario') {
        throw new AppError('VALIDATION_ERROR', 'Solo se moderan comentarios ciudadanos.')
      }
      if (current.status !== 'pendiente') {
        throw new AppError('CONFLICT', 'El comentario ya fue moderado.')
      }
      const row = await repository.updateComment(id, {
        status: input.status,
        moderatedBy: actor.userId,
        moderatedAt: new Date(),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el comentario.')
      await audit.record({
        actorUserId: actor.userId,
        action: `norm_comment.${input.status}`,
        entityType: 'norm_comments',
        entityId: id,
        after: { status: row.status },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toComment(row)
    },
    publicProjects: async (
      query: PublicNormProjectListQuery,
    ): Promise<{ items: PublicNormProjectSummary[]; meta: ReturnType<typeof paginationMeta> }> => {
      const { rows, total } = await repository.listPublicProjects({
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      const current = today()
      return {
        items: rows.map((row) => ({
          id: row.id,
          normId: row.normId,
          normSlug: row.normSlug,
          normTitle: row.normTitle,
          title: row.title,
          body: row.body,
          commentPeriodStart: row.commentPeriodStart,
          commentPeriodEnd: row.commentPeriodEnd,
          isOpen:
            (row.commentPeriodStart === null || row.commentPeriodStart <= current) &&
            (row.commentPeriodEnd === null || row.commentPeriodEnd >= current),
        })),
        meta: paginationMeta(query, total),
      }
    },
    publicComments: async (slug: string): Promise<PublicNormComments> => {
      const norm = await repository.findBySlug(slug)
      if (norm === undefined) throw new AppError('NOT_FOUND', 'No se encontró la norma.')
      const project = await repository.findProjectForNorm(norm.id)
      const comments = await repository.approvedComments(norm.id)
      return {
        project:
          project === null || project === undefined
            ? null
            : {
                id: project.id,
                title: project.title,
                body: project.body,
                commentPeriodStart: project.commentPeriodStart,
                commentPeriodEnd: project.commentPeriodEnd,
              },
        comments: comments.map((comment) => ({
          id: comment.id,
          parentId: comment.parentId,
          authorName: comment.authorName,
          body: comment.body,
          createdAt: comment.createdAt.toISOString(),
        })),
      }
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la norma.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      if ((await repository.countComments(id)) > 0) {
        throw new AppError(
          'CONFLICT',
          'La norma tiene comentarios normativos y no se puede eliminar definitivamente.',
        )
      }
      await repository.hardDelete(id, normPath(row.slug))
      await audit.record({
        actorUserId: actor.userId,
        action: 'norm.purged',
        entityType: 'norms',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type NormsService = ReturnType<typeof createNormsService>
