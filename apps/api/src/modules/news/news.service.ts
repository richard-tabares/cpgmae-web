import type {
  ContentDocument,
  CreateNewsCategoryInput,
  CreateNewsInput,
  CreateNewsTagInput,
  News,
  NewsCategory,
  NewsImage,
  NewsCategoryListQuery,
  NewsListQuery,
  NewsTag,
  NewsTagListQuery,
  PublicNewsListQuery,
  UpdateNewsCategoryInput,
  UpdateNewsInput,
  UpdateNewsTagInput,
} from '@cpgmae/contracts/content'
import type { AuditService } from '../auth/audit.js'
import type { Actor } from '../users/users.service.js'
import type { MediaService } from '../media/media.service.js'
import { richTextToPlainText, sanitizeRichText } from '../../core/content/sanitize.js'
import { slugifyName } from '../../core/content/slug.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createNewsRepository } from './news.repository.js'

type NewsRepository = ReturnType<typeof createNewsRepository>
type RevalidationQueue = { enqueueContentRevalidation: (paths: string[]) => Promise<void> }

type CategoryRow = Awaited<ReturnType<NewsRepository['categoriesFor']>>[number]
type TagRow = Awaited<ReturnType<NewsRepository['tagsFor']>>[number]
type CategoryListRow = Awaited<ReturnType<NewsRepository['listCategories']>>['rows'][number]
type TagListRow = Awaited<ReturnType<NewsRepository['listTags']>>['rows'][number]
type DocumentRow = Awaited<ReturnType<NewsRepository['documentsFor']>>[number]
type ImageRow = Awaited<ReturnType<NewsRepository['imagesFor']>>[number]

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

function toNewsImage(row: ImageRow): NewsImage {
  return {
    id: row.id,
    newsId: row.newsId,
    mediaId: row.mediaId,
    originalName: row.originalName,
    altText: row.altText ?? '',
    caption: row.caption,
    position: row.position,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function newsPath(slug: string): string {
  return `/noticias/${slug}`
}

export function createNewsService({
  repository,
  mediaService,
  audit,
  jobQueue,
  siteUrl,
}: {
  repository: NewsRepository
  mediaService: MediaService
  audit: AuditService
  jobQueue: RevalidationQueue
  siteUrl: string
}) {
  function toCategory(row: CategoryListRow): NewsCategory {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      newsCount: Number(row.newsCount),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function toTag(row: TagListRow): NewsTag {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      newsCount: Number(row.newsCount),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function articleCategory(row: CategoryRow): NewsCategory {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      newsCount: 0,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function articleTag(row: TagRow): NewsTag {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      newsCount: 0,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function toNews(
    row: NonNullable<Awaited<ReturnType<NewsRepository['findById']>>>,
    categories: NewsCategory[],
    tags: NewsTag[],
    images: NewsImage[],
    documents: ContentDocument[],
  ): News {
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      excerpt: row.excerpt,
      bodyHtml: sanitizeRichText(row.bodyHtml),
      bodyText: row.bodyText,
      coverMediaId: row.coverMediaId,
      author: row.author,
      source: row.source,
      isFeatured: row.isFeatured,
      publishedAt: row.publishedAt.toISOString(),
      status: row.publishedAt.getTime() > Date.now() ? 'scheduled' : 'published',
      url: newsPath(row.slug),
      categories,
      tags,
      images,
      documents,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt === null ? null : row.deletedAt.toISOString(),
    }
  }

  async function hydrate(
    rows: NonNullable<Awaited<ReturnType<NewsRepository['findById']>>>[],
    publicOnly = false,
  ): Promise<News[]> {
    const ids = rows.map((row) => row.id)
    const [categoryLinks, tagLinks, imageLinks, documentLinks] = await Promise.all([
      repository.categoriesFor(ids),
      repository.tagsFor(ids),
      repository.imagesFor(ids, publicOnly),
      repository.documentsFor(ids, publicOnly),
    ])
    return rows.map((row) =>
      toNews(
        row,
        categoryLinks.filter((link) => link.newsId === row.id).map(articleCategory),
        tagLinks.filter((link) => link.newsId === row.id).map(articleTag),
        imageLinks.filter((link) => link.newsId === row.id).map(toNewsImage),
        documentLinks.filter((link) => link.newsId === row.id).map(toContentDocument),
      ),
    )
  }

  async function hydrateOne(
    row: NonNullable<Awaited<ReturnType<NewsRepository['findById']>>>,
    publicOnly = false,
  ): Promise<News> {
    const [news] = await hydrate([row], publicOnly)
    if (news === undefined) throw new AppError('NOT_FOUND', 'No se encontró la noticia.')
    return news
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
      throw new AppError('VALIDATION_ERROR', 'El cuerpo de la noticia no puede estar vacío.')
    }
    return { bodyHtml: sanitizeRichText(bodyHtml), bodyText }
  }

  async function assertTaxonomies(categoryIds: string[], tagIds: string[]) {
    const uniqueCategories = [...new Set(categoryIds)]
    const uniqueTags = [...new Set(tagIds)]
    const [categories, tags] = await Promise.all([
      repository.findCategoriesByIds(uniqueCategories),
      repository.findTagsByIds(uniqueTags),
    ])
    if (categories.length !== uniqueCategories.length) {
      throw new AppError('VALIDATION_ERROR', 'Una o más categorías no existen.')
    }
    if (tags.length !== uniqueTags.length) {
      throw new AppError('VALIDATION_ERROR', 'Una o más etiquetas no existen.')
    }
    return { categories, tags }
  }

  async function assertCover(coverMediaId: string | null | undefined) {
    if (coverMediaId === undefined || coverMediaId === null) return
    const media = await mediaService.findById(coverMediaId)
    if (media === undefined || media.kind !== 'image') {
      throw new AppError('VALIDATION_ERROR', 'La portada debe ser una imagen válida.')
    }
    await mediaService.setVisibility(media.id, 'public')
  }

  async function assertImages(images: { mediaId: string }[] | undefined) {
    if (images === undefined) return
    const uniqueIds = [...new Set(images.map((image) => image.mediaId))]
    if (uniqueIds.length !== images.length) {
      throw new AppError('VALIDATION_ERROR', 'No se puede asociar dos veces la misma imagen.')
    }
    for (const mediaId of uniqueIds) {
      const media = await mediaService.findById(mediaId)
      if (media === undefined || media.kind !== 'image') {
        throw new AppError(
          'VALIDATION_ERROR',
          'Una de las imágenes no existe o no es una imagen válida.',
        )
      }
      await mediaService.setVisibility(mediaId, 'public')
    }
  }

  async function assertSlugAvailable(slug: string, exceptId?: string) {
    if (await repository.slugExists(slug, exceptId)) {
      throw new AppError('CONFLICT', 'El slug de la noticia ya existe.')
    }
    if (await repository.isUrlReserved(newsPath(slug), exceptId)) {
      throw new AppError('CONFLICT', 'La URL ya está reservada.')
    }
  }

  return {
    listAdmin: async (query: NewsListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        category: query.category,
        tag: query.tag,
        featured: query.featured,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: await hydrate(rows, false), meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicNewsListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        category: query.category,
        tag: query.tag,
        featured: query.featured,
        publishedOnly: true,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: await hydrate(rows, true), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la noticia.')
      return hydrateOne(row)
    },
    getBySlug: async (slug: string) => {
      const row = await repository.findBySlug(slug, true)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la noticia.')
      const news = await hydrateOne(row, true)
      if (news.categories.length === 0) {
        throw new AppError('NOT_FOUND', 'No se encontró la noticia.')
      }
      return news
    },
    preview: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined || row.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró la noticia.')
      }
      return hydrateOne(row)
    },
    create: async (input: CreateNewsInput, actor: Actor) => {
      if (input.categoryIds.length === 0) {
        throw new AppError('VALIDATION_ERROR', 'La noticia debe tener al menos una categoría.')
      }
      const content = assertContent(input.bodyHtml)
      const categoryIds = [...new Set(input.categoryIds)]
      const tagIds = [...new Set(input.tagIds ?? [])]
      await assertSlugAvailable(input.slug)
      await assertTaxonomies(categoryIds, tagIds)
      await assertCover(input.coverMediaId)
      await assertImages(input.images)
      const images = input.images ?? []
      const documents = input.documents ?? []
      await mediaService.validatePublicDocuments(documents.map((document) => document.mediaId))

      const row = await repository.create(
        {
          title: input.title,
          slug: input.slug,
          excerpt: input.excerpt ?? null,
          ...content,
          coverMediaId: input.coverMediaId ?? null,
          author: input.author ?? null,
          source: input.source ?? null,
          isFeatured: input.isFeatured ?? false,
          publishedAt: input.publishedAt === undefined ? new Date() : new Date(input.publishedAt),
        },
        documents,
        images,
      )
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear la noticia.')

      await repository.replaceCategories(row.id, categoryIds)
      await repository.replaceTags(row.id, tagIds)
      await audit.record({
        actorUserId: actor.userId,
        action: 'news.created',
        entityType: 'news',
        entityId: row.id,
        after: { title: row.title, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      await enqueue([newsPath(row.slug), '/noticias', '/'])

      return hydrateOne(row)
    },
    update: async (id: string, input: UpdateNewsInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró la noticia.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'La noticia está eliminada; restáurala antes de editarla.')
      }
      const content = input.bodyHtml === undefined ? undefined : assertContent(input.bodyHtml)

      if (input.categoryIds !== undefined && input.categoryIds.length === 0) {
        throw new AppError('VALIDATION_ERROR', 'La noticia debe tener al menos una categoría.')
      }
      const categoryIds =
        input.categoryIds === undefined ? undefined : [...new Set(input.categoryIds)]
      const tagIds = input.tagIds === undefined ? undefined : [...new Set(input.tagIds)]
      if (categoryIds !== undefined || tagIds !== undefined) {
        await assertTaxonomies(categoryIds ?? [], tagIds ?? [])
      }
      await assertCover(input.coverMediaId)
      await assertImages(input.images)

      const nextSlug = input.slug ?? current.slug
      const oldUrl = newsPath(current.slug)
      const nextUrl = newsPath(nextSlug)
      const slugChanged = nextSlug !== current.slug
      if (slugChanged) await assertSlugAvailable(nextSlug, id)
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
          ...(input.excerpt === undefined ? {} : { excerpt: input.excerpt }),
          ...(content ?? {}),
          ...(input.coverMediaId === undefined ? {} : { coverMediaId: input.coverMediaId }),
          ...(input.author === undefined ? {} : { author: input.author }),
          ...(input.source === undefined ? {} : { source: input.source }),
          ...(input.isFeatured === undefined ? {} : { isFeatured: input.isFeatured }),
          ...(input.publishedAt === undefined ? {} : { publishedAt: new Date(input.publishedAt) }),
        },
        input.documents,
        input.images,
      )
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la noticia.')

      if (categoryIds !== undefined) {
        await repository.replaceCategories(id, categoryIds)
      }
      if (tagIds !== undefined) {
        await repository.replaceTags(id, tagIds)
      }
      if (slugChanged) {
        await repository.createRedirect(oldUrl, nextUrl)
      }

      await audit.record({
        actorUserId: actor.userId,
        action: 'news.updated',
        entityType: 'news',
        entityId: id,
        after: { title: row.title, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      await enqueue([oldUrl, nextUrl, '/noticias', '/'])

      return hydrateOne(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la noticia.')
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'news.deleted',
        entityType: 'news',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      await enqueue([newsPath(row.slug), '/noticias', '/'])
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la noticia.')
      if (row.deletedAt === null) return hydrateOne(row)

      if (await repository.slugExists(row.slug, id)) {
        throw new AppError('CONFLICT', 'La URL de la noticia fue reasignada.')
      }
      if (await repository.isUrlReserved(newsPath(row.slug), id)) {
        throw new AppError('CONFLICT', 'La URL de la noticia fue reasignada.')
      }
      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró la noticia.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'news.restored',
        entityType: 'news',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      await enqueue([newsPath(row.slug), '/noticias', '/'])
      return hydrateOne(restored)
    },
    listCategories: async (query: NewsCategoryListQuery) => {
      const { rows, total } = await repository.listCategories({
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toCategory), meta: paginationMeta(query, total) }
    },
    listTags: async (query: NewsTagListQuery) => {
      const { rows, total } = await repository.listTags({
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toTag), meta: paginationMeta(query, total) }
    },
    createCategory: async (input: CreateNewsCategoryInput) => {
      const slug = slugifyName(input.name)
      if (slug.length === 0) {
        throw new AppError('VALIDATION_ERROR', 'El nombre de la categoría no es válido.')
      }
      if (await repository.categorySlugExists(slug)) {
        throw new AppError('CONFLICT', 'La categoría ya existe.')
      }
      const row = await repository.createCategory({
        name: input.name,
        slug,
        description: input.description ?? null,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se creó la categoría.')
      return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        newsCount: 0,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      }
    },
    updateCategory: async (id: string, input: UpdateNewsCategoryInput) => {
      const current = await repository.findCategoryById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró la categoría.')
      const slug = input.name === undefined ? current.slug : slugifyName(input.name)
      if (slug.length === 0) {
        throw new AppError('VALIDATION_ERROR', 'El nombre de la categoría no es válido.')
      }
      if (slug !== current.slug && (await repository.categorySlugExists(slug, id))) {
        throw new AppError('CONFLICT', 'La categoría ya existe.')
      }
      const row = await repository.updateCategory(id, {
        ...(input.name === undefined ? {} : { name: input.name, slug }),
        ...(input.description === undefined ? {} : { description: input.description }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la categoría.')
      return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        newsCount: await repository.countNewsByCategory(id),
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      }
    },
    deleteCategory: async (id: string) => {
      const current = await repository.findCategoryById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró la categoría.')
      if ((await repository.countNewsByCategory(id)) > 0) {
        throw new AppError('CONFLICT', 'La categoría tiene noticias asociadas.')
      }
      await repository.softDeleteCategory(id)
    },
    createTag: async (input: CreateNewsTagInput) => {
      const slug = slugifyName(input.name)
      if (slug.length === 0) {
        throw new AppError('VALIDATION_ERROR', 'El nombre de la etiqueta no es válido.')
      }
      if (await repository.tagSlugExists(slug)) {
        throw new AppError('CONFLICT', 'La etiqueta ya existe.')
      }
      const row = await repository.createTag({ name: input.name, slug })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se creó la etiqueta.')
      return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        newsCount: 0,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      }
    },
    updateTag: async (id: string, input: UpdateNewsTagInput) => {
      const current = await repository.findTagById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró la etiqueta.')
      const slug = input.name === undefined ? current.slug : slugifyName(input.name)
      if (slug.length === 0) {
        throw new AppError('VALIDATION_ERROR', 'El nombre de la etiqueta no es válido.')
      }
      if (slug !== current.slug && (await repository.tagSlugExists(slug, id))) {
        throw new AppError('CONFLICT', 'La etiqueta ya existe.')
      }
      const row = await repository.updateTag(id, {
        ...(input.name === undefined ? {} : { name: input.name, slug }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la etiqueta.')
      return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        newsCount: await repository.countNewsByTag(id),
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      }
    },
    deleteTag: async (id: string) => {
      const current = await repository.findTagById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró la etiqueta.')
      if ((await repository.countNewsByTag(id)) > 0) {
        throw new AppError('CONFLICT', 'La etiqueta tiene noticias asociadas.')
      }
      await repository.softDeleteTag(id)
    },
    rss: async () => {
      const { rows } = await repository.list({ publishedOnly: true, offset: 0, limit: 50 })
      const items = await hydrate(rows)
      const baseUrl = siteUrl.replace(/\/$/, '')
      const entries = items
        .map((item) => {
          const link = `${baseUrl}${item.url}`
          return [
            '<item>',
            `<title>${escapeXml(item.title)}</title>`,
            `<link>${escapeXml(link)}</link>`,
            `<guid isPermaLink="true">${escapeXml(link)}</guid>`,
            `<pubDate>${new Date(item.publishedAt).toUTCString()}</pubDate>`,
            `<description>${escapeXml(item.excerpt ?? item.bodyText.slice(0, 300))}</description>`,
            ...item.categories.map(
              (category) => `<category>${escapeXml(category.name)}</category>`,
            ),
            '</item>',
          ].join('')
        })
        .join('')

      return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0">',
        '<channel>',
        '<title>Noticias CPGMAE</title>',
        `<link>${escapeXml(`${baseUrl}/noticias`)}</link>`,
        '<description>Noticias publicadas por el CPGMAE.</description>',
        '<language>es-CO</language>',
        entries,
        '</channel>',
        '</rss>',
      ].join('')
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la noticia.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id, newsPath(row.slug))
      await audit.record({
        actorUserId: actor.userId,
        action: 'news.purged',
        entityType: 'news',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

export type NewsService = ReturnType<typeof createNewsService>
