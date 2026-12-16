import type {
  CreateGalleryInput,
  CreateGalleryItemInput,
  Gallery,
  GalleryItem,
  GalleryListQuery,
  PublicGalleryListQuery,
  ReorderGalleryItemsInput,
  UpdateGalleryInput,
  UpdateGalleryItemInput,
} from '@cpgmae/contracts/content'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createGalleriesRepository } from './galleries.repository.js'

type GalleriesRepository = ReturnType<typeof createGalleriesRepository>
type GalleryRow = NonNullable<Awaited<ReturnType<GalleriesRepository['findById']>>>
type GalleryItemRow = NonNullable<Awaited<ReturnType<GalleriesRepository['findItemById']>>>

export function galleryPath(slug: string): string {
  return `/galeria/${slug}`
}

export function createGalleriesService({
  repository,
  mediaService,
  audit,
}: {
  repository: GalleriesRepository
  mediaService: MediaService
  audit: AuditService
}) {
  function toItem(row: GalleryItemRow): GalleryItem {
    return {
      id: row.id,
      galleryId: row.galleryId,
      mediaId: row.mediaId,
      altText: row.altText ?? '',
      caption: row.caption,
      credit: row.credit,
      position: row.position,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function toGallery(row: GalleryRow, items: GalleryItemRow[]): Gallery {
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      description: row.description,
      coverMediaId: row.coverMediaId,
      items: items.filter((item) => item.galleryId === row.id).map(toItem),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt === null ? null : row.deletedAt.toISOString(),
    }
  }

  async function hydrate(rows: GalleryRow[]): Promise<Gallery[]> {
    const items = await repository.itemsFor(rows.map((row) => row.id))
    return rows.map((row) => toGallery(row, items))
  }

  async function hydrateOne(row: GalleryRow): Promise<Gallery> {
    const [gallery] = await hydrate([row])
    if (gallery === undefined) throw new AppError('NOT_FOUND', 'No se encontró la galería.')
    return gallery
  }

  async function assertSlug(slug: string, exceptId?: string) {
    if (await repository.slugExists(slug, exceptId)) {
      throw new AppError('CONFLICT', 'El slug de la galería ya existe.')
    }
  }

  async function assertUrlAvailable(url: string, contentId?: string) {
    if (await repository.isUrlReserved(url, contentId)) {
      throw new AppError('CONFLICT', 'La URL de la galería ya está reservada.')
    }
  }

  async function assertImage(mediaId: string, label: string) {
    const media = await mediaService.findById(mediaId)
    if (media === undefined || media.kind !== 'image') {
      throw new AppError('VALIDATION_ERROR', `${label} debe ser una imagen existente.`)
    }
    await mediaService.setVisibility(mediaId, 'public')
  }

  return {
    listAdmin: async (query: GalleryListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: await hydrate(rows), meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicGalleryListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: await hydrate(rows), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la galería.')
      return hydrateOne(row)
    },
    getBySlug: async (slug: string) => {
      const row = await repository.findBySlug(slug)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la galería.')
      return hydrateOne(row)
    },
    create: async (input: CreateGalleryInput, actor: Actor) => {
      await assertSlug(input.slug)
      await assertUrlAvailable(galleryPath(input.slug))
      if (input.coverMediaId !== undefined && input.coverMediaId !== null) {
        await assertImage(input.coverMediaId, 'La portada')
      }
      const row = await repository.create({
        title: input.title,
        slug: input.slug,
        description: input.description ?? null,
        coverMediaId: input.coverMediaId ?? null,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear la galería.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'gallery.created',
        entityType: 'galleries',
        entityId: row.id,
        after: { title: row.title, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return hydrateOne(row)
    },
    update: async (id: string, input: UpdateGalleryInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró la galería.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'La galería está eliminada; restáurala antes de editarla.')
      }
      if (input.slug !== undefined && input.slug !== current.slug) {
        await assertSlug(input.slug, id)
        await assertUrlAvailable(galleryPath(input.slug), id)
      }
      if (input.coverMediaId !== undefined && input.coverMediaId !== null) {
        await assertImage(input.coverMediaId, 'La portada')
      }
      const row = await repository.update(id, input)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la galería.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'gallery.updated',
        entityType: 'galleries',
        entityId: id,
        after: { title: row.title, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return hydrateOne(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la galería.')
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'gallery.deleted',
        entityType: 'galleries',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la galería.')
      if (row.deletedAt === null) return hydrateOne(row)
      await assertSlug(row.slug, id)
      await assertUrlAvailable(galleryPath(row.slug), id)
      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró la galería.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'gallery.restored',
        entityType: 'galleries',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return hydrateOne(restored)
    },
    addItem: async (galleryId: string, input: CreateGalleryItemInput, actor: Actor) => {
      const gallery = await repository.findById(galleryId)
      if (gallery === undefined || gallery.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró la galería.')
      }
      await assertImage(input.mediaId, 'El elemento')
      if (input.altText.trim().length === 0) {
        throw new AppError('VALIDATION_ERROR', 'El texto alternativo es obligatorio.')
      }
      const position =
        input.position === undefined
          ? (await repository.maxPosition(galleryId)) + 1
          : input.position
      const row = await repository.createItem({
        galleryId,
        mediaId: input.mediaId,
        altText: input.altText,
        caption: input.caption ?? null,
        credit: input.credit ?? null,
        position,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el elemento.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'gallery.item_created',
        entityType: 'galleries',
        entityId: galleryId,
        after: { itemId: row.id },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toItem(row)
    },
    updateItem: async (
      galleryId: string,
      itemId: string,
      input: UpdateGalleryItemInput,
      actor: Actor,
    ) => {
      const gallery = await repository.findById(galleryId)
      if (gallery === undefined || gallery.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró la galería.')
      }
      const item = await repository.findItemById(itemId)
      if (item === undefined || item.galleryId !== galleryId) {
        throw new AppError('NOT_FOUND', 'No se encontró el elemento de la galería.')
      }
      if (input.altText !== undefined && input.altText.trim().length === 0) {
        throw new AppError('VALIDATION_ERROR', 'El texto alternativo es obligatorio.')
      }

      const row = await repository.updateItem(itemId, {
        ...(input.altText === undefined ? {} : { altText: input.altText }),
        ...(input.caption === undefined ? {} : { caption: input.caption }),
        ...(input.credit === undefined ? {} : { credit: input.credit }),
      })
      if (row === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el elemento de la galería.')
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'gallery.item_updated',
        entityType: 'galleries',
        entityId: galleryId,
        after: { itemId },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toItem(row)
    },
    reorderItems: async (
      galleryId: string,
      input: ReorderGalleryItemsInput,
      actor: Actor,
    ) => {
      const gallery = await repository.findById(galleryId)
      if (gallery === undefined || gallery.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró la galería.')
      }
      const current = await repository.itemsFor([galleryId])
      const byId = new Set(current.map((item) => item.id))
      if (new Set(input.items.map((item) => item.id)).size !== input.items.length) {
        throw new AppError('VALIDATION_ERROR', 'No se pueden repetir elementos en el orden.')
      }
      for (const entry of input.items) {
        if (!byId.has(entry.id)) {
          throw new AppError('VALIDATION_ERROR', 'Un elemento no pertenece a la galería.')
        }
      }
      await repository.reorder(input.items)
      await audit.record({
        actorUserId: actor.userId,
        action: 'gallery.items_reordered',
        entityType: 'galleries',
        entityId: galleryId,
        after: { items: input.items },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return hydrateOne(gallery)
    },
    removeItem: async (galleryId: string, itemId: string, actor: Actor) => {
      const item = await repository.findItemById(itemId)
      if (item === undefined || item.galleryId !== galleryId) {
        throw new AppError('NOT_FOUND', 'No se encontró el elemento de la galería.')
      }
      await repository.deleteItem(itemId)
      await audit.record({
        actorUserId: actor.userId,
        action: 'gallery.item_deleted',
        entityType: 'galleries',
        entityId: galleryId,
        after: { itemId },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la galería.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id, galleryPath(row.slug))
      await audit.record({
        actorUserId: actor.userId,
        action: 'gallery.purged',
        entityType: 'galleries',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type GalleriesService = ReturnType<typeof createGalleriesService>
