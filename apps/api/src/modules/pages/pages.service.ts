import {
  isReservedPageSlug,
  type ContentDocument,
  type CreatePageInput,
  type Page,
  type PageListQuery,
  type PublicPageListQuery,
  type UpdatePageInput,
} from '@cpgmae/contracts/content'
import type { AuditService } from '../auth/audit.js'
import type { Actor } from '../users/users.service.js'
import { richTextToPlainText, sanitizeRichText } from '../../core/content/sanitize.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createPagesRepository } from './pages.repository.js'

type PagesRepository = ReturnType<typeof createPagesRepository>
type PageRow = NonNullable<Awaited<ReturnType<PagesRepository['findById']>>>
type DocumentRow = Awaited<ReturnType<PagesRepository['documentsFor']>>[number]
type RevalidationQueue = { enqueueContentRevalidation: (paths: string[]) => Promise<void> }
type DocumentsValidator = { validatePublicDocuments: (mediaIds: string[]) => Promise<void> }

function toContentDocument(row: DocumentRow): ContentDocument {
  return {
    mediaId: row.mediaId,
    title: row.title,
    originalName: row.originalName,
    mimeType: row.mimeType,
    extension: row.extension,
    sizeBytes: row.sizeBytes,
  }
}

export function pagePath(section: string, slug: string): string {
  return `/${section}/${slug}`
}

export function createPagesService({
  repository,
  mediaService,
  audit,
  jobQueue,
}: {
  repository: PagesRepository
  mediaService: DocumentsValidator
  audit: AuditService
  jobQueue: RevalidationQueue
}) {
  function toPage(row: PageRow, documents: ContentDocument[]): Page {
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      section: row.section as Page['section'],
      excerpt: row.excerpt,
      bodyHtml: sanitizeRichText(row.bodyHtml),
      bodyText: row.bodyText,
      metaTitle: row.metaTitle,
      metaDescription: row.metaDescription,
      publishedAt: row.publishedAt.toISOString(),
      status: row.publishedAt.getTime() > Date.now() ? 'scheduled' : 'published',
      url: pagePath(row.section, row.slug),
      documents,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt === null ? null : row.deletedAt.toISOString(),
    }
  }

  async function hydrate(rows: PageRow[], publicOnly: boolean): Promise<Page[]> {
    const links = await repository.documentsFor(
      rows.map((row) => row.id),
      publicOnly,
    )
    return rows.map((row) =>
      toPage(row, links.filter((link) => link.pageId === row.id).map(toContentDocument)),
    )
  }

  async function hydrateOne(row: PageRow, publicOnly: boolean): Promise<Page> {
    const [page] = await hydrate([row], publicOnly)
    if (page === undefined) throw new AppError('NOT_FOUND', 'No se encontró la página.')
    return page
  }

  async function enqueue(paths: string[]) {
    try {
      await jobQueue.enqueueContentRevalidation(paths)
    } catch {
      // La revalidación es best-effort y nunca debe bloquear la publicación.
    }
  }

  function assertContent(bodyHtml: string) {
    const bodyText = richTextToPlainText(sanitizeRichText(bodyHtml))
    if (bodyText.length === 0) {
      throw new AppError('VALIDATION_ERROR', 'El cuerpo de la página no puede estar vacío.')
    }
    return { bodyHtml: sanitizeRichText(bodyHtml), bodyText }
  }

  async function assertUrlAvailable(url: string, contentId?: string) {
    if (await repository.isUrlReserved(url, contentId)) {
      throw new AppError('CONFLICT', 'La URL ya está reservada.')
    }
  }

  function assertSectionSlugAvailable(section: Page['section'], slug: string, url: string) {
    if (isReservedPageSlug(section, slug)) {
      throw new AppError(
        'CONFLICT',
        `La URL ${url} está reservada por una sección del portal. Elige otro slug.`,
      )
    }
  }

  return {
    listAdmin: async (query: PageListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        section: query.section,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: await hydrate(rows, false), meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicPageListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        section: query.section,
        publishedOnly: true,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: await hydrate(rows, true), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la página.')
      return hydrateOne(row, false)
    },
    getBySlug: async (slug: string) => {
      const row = await repository.findBySlug(slug, true)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la página.')
      return hydrateOne(row, true)
    },
    preview: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined || row.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró la página.')
      }
      return hydrateOne(row, false)
    },
    create: async (input: CreatePageInput, actor: Actor) => {
      const content = assertContent(input.bodyHtml)
      const url = pagePath(input.section, input.slug)
      const documents = input.documents ?? []
      await mediaService.validatePublicDocuments(documents.map((document) => document.mediaId))
      assertSectionSlugAvailable(input.section, input.slug, url)

      if (await repository.slugExists(input.slug)) {
        throw new AppError('CONFLICT', 'El slug de la página ya existe.')
      }
      await assertUrlAvailable(url)

      const row = await repository.create(
        {
          title: input.title,
          slug: input.slug,
          section: input.section,
          excerpt: input.excerpt ?? null,
          ...content,
          metaTitle: input.metaTitle ?? null,
          metaDescription: input.metaDescription ?? null,
          publishedAt: input.publishedAt === undefined ? new Date() : new Date(input.publishedAt),
        },
        documents,
      )
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear la página.')

      await audit.record({
        actorUserId: actor.userId,
        action: 'page.created',
        entityType: 'pages',
        entityId: row.id,
        after: { title: row.title, slug: row.slug, section: row.section },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      await enqueue([url, '/'])

      return hydrateOne(row, false)
    },
    update: async (id: string, input: UpdatePageInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró la página.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'La página está eliminada; restáurala antes de editarla.')
      }

      const content = input.bodyHtml === undefined ? undefined : assertContent(input.bodyHtml)
      const nextSlug = input.slug ?? current.slug
      const nextSection = (input.section ?? current.section) as Page['section']
      const nextUrl = pagePath(nextSection, nextSlug)
      const oldUrl = pagePath(current.section, current.slug)
      const slugChanged = nextSlug !== current.slug || nextSection !== current.section
      assertSectionSlugAvailable(nextSection, nextSlug, nextUrl)

      if (input.slug !== undefined && input.slug !== current.slug) {
        if (await repository.slugExists(input.slug, id)) {
          throw new AppError('CONFLICT', 'El slug de la página ya existe.')
        }
      }
      if (slugChanged) await assertUrlAvailable(nextUrl, id)
      if (input.documents !== undefined) {
        await mediaService.validatePublicDocuments(
          input.documents.map((document) => document.mediaId),
        )
      }

      const row = await repository.update(
        id,
        {
          ...(input.title === undefined ? {} : { title: input.title }),
          ...(input.slug === undefined ? {} : { slug: input.slug }),
          ...(input.section === undefined ? {} : { section: input.section }),
          ...(input.excerpt === undefined ? {} : { excerpt: input.excerpt }),
          ...(content ?? {}),
          ...(input.metaTitle === undefined ? {} : { metaTitle: input.metaTitle }),
          ...(input.metaDescription === undefined
            ? {}
            : { metaDescription: input.metaDescription }),
          ...(input.publishedAt === undefined ? {} : { publishedAt: new Date(input.publishedAt) }),
        },
        input.documents,
      )
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la página.')

      if (slugChanged) {
        await repository.createRedirect(oldUrl, nextUrl)
      }

      await audit.record({
        actorUserId: actor.userId,
        action: 'page.updated',
        entityType: 'pages',
        entityId: id,
        after: { title: row.title, slug: row.slug, section: row.section },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      await enqueue([oldUrl, nextUrl, '/'])

      return hydrateOne(row, false)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la página.')
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'page.deleted',
        entityType: 'pages',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      await enqueue([pagePath(row.section, row.slug), '/'])
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la página.')
      if (row.deletedAt === null) return hydrateOne(row, false)

      if (await repository.slugExists(row.slug, id)) {
        throw new AppError('CONFLICT', 'La URL de la página fue reasignada.')
      }
      const url = pagePath(row.section, row.slug)
      await assertUrlAvailable(url, id)

      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró la página.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'page.restored',
        entityType: 'pages',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      await enqueue([url, '/'])
      return hydrateOne(restored, false)
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la página.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id, pagePath(row.section, row.slug))
      await audit.record({
        actorUserId: actor.userId,
        action: 'page.purged',
        entityType: 'pages',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type PagesService = ReturnType<typeof createPagesService>
