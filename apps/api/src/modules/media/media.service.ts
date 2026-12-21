import { unlink } from 'node:fs/promises'
import type {
  Media,
  MediaListQuery,
  ThumbnailSize,
  UpdateMediaInput,
} from '@cpgmae/contracts/media'
import type { AuditService } from '../auth/audit.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import { sha256 } from '../../core/files/checksum.js'
import { validateUploadedFile } from '../../core/files/file-validation.js'
import { processImage } from '../../core/files/image-processing.js'
import {
  resolveMediaFile,
  storeMediaFile,
  thumbnailStorageKey,
} from '../../core/files/media-storage.js'
import type { createMediaRepository } from './media.repository.js'

type MediaRepository = ReturnType<typeof createMediaRepository>

export function createMediaService({
  repository,
  audit,
  uploadDir,
}: {
  repository: MediaRepository
  audit: AuditService
  uploadDir: string
}) {
  return {
    upload: async (
      input: {
        buffer: Buffer
        originalName: string
        mimeType: string
        altText?: string
        caption?: string
        credit?: string
        title?: string
        description?: string
        documentType?: string
        publicationDate?: string
        source?: string
        author?: string
        accessibilityChecked?: boolean
        accessibilityNotes?: string
      },
      actor: Actor,
    ) => {
      const validated = await validateUploadedFile({
        buffer: input.buffer,
        originalName: input.originalName,
        declaredMimeType: input.mimeType,
      })
      const isImage = validated.kind === 'image'

      if (isImage && (input.altText === undefined || input.altText.trim().length === 0)) {
        throw new AppError('VALIDATION_ERROR', 'El texto alternativo es obligatorio.')
      }

      const processed = isImage ? await processImage(input.buffer) : null
      const buffer = processed?.buffer ?? input.buffer
      const checksumSha256 = sha256(buffer)
      const warnings =
        (await repository.countByChecksum(checksumSha256)) > 0 ? ['duplicate_checksum'] : []

      const stored = await storeMediaFile({
        uploadDir,
        buffer,
        kind: validated.kind,
        extension: validated.extension,
        thumbnails: processed?.thumbnails,
      })

      try {
        const row = await repository.create({
          storageKey: stored.storageKey,
          originalName: input.originalName,
          mimeType: validated.mimeType,
          extension: validated.extension,
          sizeBytes: buffer.byteLength,
          checksumSha256,
          kind: validated.kind,
          visibility: 'private',
          width: processed?.width ?? null,
          height: processed?.height ?? null,
          thumbnailKey: stored.thumbnailKey,
          altText: input.altText?.trim() ?? null,
          caption: input.caption?.trim() ?? null,
          credit: input.credit?.trim() ?? null,
          title: normalizeText(input.title ?? null),
          description: normalizeText(input.description ?? null),
          documentType: normalizeText(input.documentType ?? null),
          publicationDate: input.publicationDate ?? null,
          source: normalizeText(input.source ?? null),
          author: normalizeText(input.author ?? null),
          accessibilityChecked: input.accessibilityChecked === true,
          accessibilityNotes: normalizeText(input.accessibilityNotes ?? null),
        })

        if (row === undefined) {
          throw new AppError('INTERNAL_ERROR', 'No se pudo registrar el medio.')
        }

        await audit.record({
          actorUserId: actor.userId,
          action: 'media.uploaded',
          entityType: 'media',
          entityId: row.id,
          after: { kind: row.kind, originalName: row.originalName },
          ipAddress: actor.ipAddress,
          userAgent: actor.userAgent,
          requestId: actor.requestId,
        })

        return { media: toMedia(row), warnings }
      } catch (error) {
        await Promise.allSettled([
          unlink(stored.absolutePath),
          ...(stored.absoluteThumbnailPath === null ? [] : [unlink(stored.absoluteThumbnailPath)]),
        ])
        throw error
      }
    },
    list: async (query: MediaListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        kind: query.kind,
        visibility: query.visibility,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return {
        items: rows.map(toMedia),
        meta: paginationMeta(query, total),
      }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el medio.')
      return toMedia(row)
    },
    update: async (id: string, input: UpdateMediaInput, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el medio.')

      const nextAltText = normalizeText(input.altText === undefined ? row.altText : input.altText)
      const nextVisibility =
        input.visibility ?? (row.visibility === 'public' ? 'public' : 'private')
      const nextDocumentTitle = normalizeText(
        input.title === undefined ? row.title : input.title,
      )
      const nextDocumentDescription = normalizeText(
        input.description === undefined ? row.description : input.description,
      )
      const nextDocumentType = normalizeText(
        input.documentType === undefined ? row.documentType : input.documentType,
      )
      const nextPublicationDate =
        input.publicationDate === undefined ? row.publicationDate : input.publicationDate
      const nextAccessibilityChecked =
        input.accessibilityChecked ?? row.accessibilityChecked

      if (
        nextVisibility === 'public' &&
        row.kind === 'image' &&
        (nextAltText === null || nextAltText.length === 0)
      ) {
        throw new AppError(
          'VALIDATION_ERROR',
          'El texto alternativo es obligatorio para imágenes públicas.',
        )
      }

      if (nextVisibility === 'public' && row.kind === 'document') {
        if (
          nextDocumentTitle === null ||
          nextDocumentDescription === null ||
          nextDocumentType === null ||
          nextPublicationDate === null
        ) {
          throw new AppError(
            'VALIDATION_ERROR',
            'Completa título, descripción, tipo y fecha de publicación del documento.',
          )
        }
        if (!nextAccessibilityChecked) {
          throw new AppError(
            'VALIDATION_ERROR',
            'Debes confirmar la revisión de accesibilidad para publicar el documento.',
          )
        }
      }

      if (input.visibility === 'private' && (await repository.countPageNewsReferences(id)) > 0) {
        throw new AppError(
          'CONFLICT',
          'El medio está asociado a una página o noticia. Retíralo antes de hacerlo privado.',
        )
      }

      const updated = await repository.update(id, {
        ...(input.altText === undefined ? {} : { altText: nextAltText }),
        ...(input.caption === undefined ? {} : { caption: normalizeText(input.caption) }),
        ...(input.credit === undefined ? {} : { credit: normalizeText(input.credit) }),
        ...(input.visibility === undefined ? {} : { visibility: input.visibility }),
        ...(input.title === undefined ? {} : { title: nextDocumentTitle }),
        ...(input.description === undefined ? {} : { description: nextDocumentDescription }),
        ...(input.documentType === undefined ? {} : { documentType: nextDocumentType }),
        ...(input.publicationDate === undefined ? {} : { publicationDate: nextPublicationDate }),
        ...(input.source === undefined ? {} : { source: normalizeText(input.source) }),
        ...(input.author === undefined ? {} : { author: normalizeText(input.author) }),
        ...(input.accessibilityChecked === undefined
          ? {}
          : { accessibilityChecked: nextAccessibilityChecked }),
        ...(input.accessibilityNotes === undefined
          ? {}
          : { accessibilityNotes: normalizeText(input.accessibilityNotes) }),
      })
      if (updated === undefined) throw new AppError('NOT_FOUND', 'No se encontró el medio.')

      await audit.record({
        actorUserId: actor.userId,
        action: 'media.updated',
        entityType: 'media',
        entityId: id,
        after: { altText: updated.altText, visibility: updated.visibility },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })

      return toMedia(updated)
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findByIdIncludingDeleted(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el medio.')
      if (row.deletedAt === null) return toMedia(row)

      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró el medio.')

      await audit.record({
        actorUserId: actor.userId,
        action: 'media.restored',
        entityType: 'media',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })

      return toMedia(restored)
    },
    getPublicMeta: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined || row.visibility !== 'public') {
        throw new AppError('NOT_FOUND', 'No se encontró el medio.')
      }
      return {
        id: row.id,
        mimeType: row.mimeType,
        width: row.width,
        height: row.height,
        altText: row.altText,
        caption: row.caption,
        credit: row.credit,
      }
    },
    validatePublicDocuments: async (mediaIds: string[]) => {
      const uniqueIds = [...new Set(mediaIds)]
      if (uniqueIds.length === 0) return
      const rows = await repository.findPublicDocumentsByIds(uniqueIds)
      if (rows.length !== uniqueIds.length) {
        throw new AppError(
          'VALIDATION_ERROR',
          'Uno o más documentos no existen, no son documentos o no son públicos.',
        )
      }
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el medio.')
      const references = await repository.countDocumentReferences(id)
      if (references > 0) {
        throw new AppError(
          'CONFLICT',
          'El medio está asociado a una página, noticia o ítem de Transparencia.',
        )
      }
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'media.deleted',
        entityType: 'media',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    resolvePublicFile: async (id: string, size?: ThumbnailSize) => {
      const row = await repository.findById(id)
      if (row === undefined || row.visibility !== 'public') {
        throw new AppError('NOT_FOUND', 'No se encontró el medio.')
      }

      if (size !== undefined && row.kind !== 'image') {
        throw new AppError('NOT_FOUND', 'No se encontró la miniatura.')
      }

      if (size === undefined) {
        return {
          path: resolveMediaFile(uploadDir, row.storageKey),
          mimeType: row.mimeType,
          downloadName: row.originalName,
        }
      }

      return {
        path: resolveMediaFile(uploadDir, thumbnailStorageKey(row.storageKey, size)),
        mimeType: 'image/webp',
        downloadName: `${row.originalName}-${size}.webp`,
      }
    },
    resolveAdminFile: async (id: string) => {
      const row = await repository.findByIdIncludingDeleted(id)
      if (row === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el medio.')
      }

      return {
        path: resolveMediaFile(uploadDir, row.storageKey),
        mimeType: row.mimeType,
        downloadName: row.originalName,
      }
    },
    setVisibility: (id: string, visibility: 'public' | 'private') =>
      repository.setVisibility(id, visibility),
    findById: (id: string) => repository.findById(id),
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findByIdIncludingDeleted(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el medio.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      if ((await repository.countAllReferences(id)) > 0) {
        throw new AppError(
          'CONFLICT',
          'El medio está en uso por otro contenido y no se puede eliminar definitivamente.',
        )
      }
      await repository.hardDelete(id)
      const files = [
        resolveMediaFile(uploadDir, row.storageKey),
        ...[320, 768, 1280].map((size) =>
          resolveMediaFile(
            uploadDir,
            thumbnailStorageKey(row.storageKey, size as 320 | 768 | 1280),
          ),
        ),
      ]
      await Promise.allSettled(files.map((file) => unlink(file)))
      await audit.record({
        actorUserId: actor.userId,
        action: 'media.purged',
        entityType: 'media',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

function toMedia(row: {
  id: string
  storageKey: string
  originalName: string
  mimeType: string
  extension: string
  sizeBytes: number
  checksumSha256: string
  kind: string
  visibility: string
  width: number | null
  height: number | null
  thumbnailKey: string | null
  altText: string | null
  caption: string | null
  credit: string | null
  title: string | null
  description: string | null
  documentType: string | null
  publicationDate: string | null
  source: string | null
  author: string | null
  accessibilityChecked: boolean
  accessibilityNotes: string | null
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null
}): Media {
  return {
    id: row.id,
    storageKey: row.storageKey,
    originalName: row.originalName,
    mimeType: row.mimeType,
    extension: row.extension,
    sizeBytes: row.sizeBytes,
    checksumSha256: row.checksumSha256,
    kind: row.kind === 'image' ? 'image' : 'document',
    visibility: row.visibility === 'public' ? 'public' : 'private',
    width: row.width,
    height: row.height,
    thumbnailKey: row.thumbnailKey,
    altText: row.altText,
    caption: row.caption,
    credit: row.credit,
    title: row.title,
    description: row.description,
    documentType: row.documentType,
    publicationDate: row.publicationDate,
    source: row.source,
    author: row.author,
    accessibilityChecked: row.accessibilityChecked,
    accessibilityNotes: row.accessibilityNotes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt === null ? null : row.deletedAt.toISOString(),
  }
}

function normalizeText(value: string | null): string | null {
  if (value === null) return null
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

export type MediaService = ReturnType<typeof createMediaService>
