import type {
  CreateDocumentInput,
  CreateDocumentVersionInput,
  Document,
  DocumentListQuery,
  DocumentVersion,
  UpdateDocumentInput,
} from '@cpgmae/contracts/content'
import type { AuditService } from '../auth/audit.js'
import type { Actor } from '../users/users.service.js'
import type { MediaService } from '../media/media.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createDocumentsRepository } from './documents.repository.js'

type DocumentsRepository = ReturnType<typeof createDocumentsRepository>

export function createDocumentsService({
  repository,
  mediaService,
  audit,
}: {
  repository: DocumentsRepository
  mediaService: MediaService
  audit: AuditService
}) {
  async function buildDocument(
    row: NonNullable<Awaited<ReturnType<DocumentsRepository['findById']>>>,
    sectionCodes?: string[],
  ): Promise<Document> {
    const sections =
      sectionCodes ?? (await repository.sectionCodesFor([row.id])).map((item) => item.code)

    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      description: row.description,
      documentType: row.documentType,
      publicationDate: row.publicationDate,
      source: row.source,
      author: row.author,
      mediaId: row.mediaId,
      checksumSha256: row.checksumSha256,
      currentVersion: row.currentVersion,
      accessibilityChecked: row.accessibilityChecked,
      accessibilityNotes: row.accessibilityNotes,
      transparencySectionCodes: sections,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt === null ? null : row.deletedAt.toISOString(),
    }
  }

  async function documentWithSections(
    row: NonNullable<Awaited<ReturnType<DocumentsRepository['findById']>>>,
  ): Promise<Document> {
    return buildDocument(row)
  }

  async function requireDocumentMedia(mediaId: string) {
    const media = await mediaService.findById(mediaId)
    if (media === undefined || media.kind !== 'document') {
      throw new AppError('VALIDATION_ERROR', 'El documento debe referenciar un archivo válido.')
    }
    return media
  }

  async function requireSections(codes: string[]) {
    const sections = await repository.findSectionsByCodes(codes)
    if (sections.length !== codes.length) {
      throw new AppError('VALIDATION_ERROR', 'Una o más secciones de Transparencia no existen.')
    }
    return sections
  }

  return {
    list: async (query: DocumentListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        documentType: query.documentType,
        sectionCode: query.sectionCode,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      const sectionLinks = await repository.sectionCodesFor(rows.map((row) => row.id))
      const codesByDocument = new Map<string, string[]>()
      for (const link of sectionLinks) {
        codesByDocument.set(link.documentId, [
          ...(codesByDocument.get(link.documentId) ?? []),
          link.code,
        ])
      }

      return {
        items: await Promise.all(
          rows.map((row) => buildDocument(row, codesByDocument.get(row.id) ?? [])),
        ),
        meta: paginationMeta(query, total),
      }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el documento.')
      return documentWithSections(row)
    },
    getBySlug: async (slug: string) => {
      const row = await repository.findBySlug(slug)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el documento.')
      return documentWithSections(row)
    },
    create: async (input: CreateDocumentInput, actor: Actor) => {
      if (!input.accessibilityChecked) {
        throw new AppError('VALIDATION_ERROR', 'El checklist de accesibilidad es obligatorio.')
      }

      if (await repository.slugExists(input.slug)) {
        throw new AppError('CONFLICT', 'El slug del documento ya existe.')
      }

      const media = await requireDocumentMedia(input.mediaId)
      const sections = await requireSections(input.transparencySectionCodes)

      const row = await repository.create({
        title: input.title,
        slug: input.slug,
        description: input.description,
        documentType: input.documentType,
        publicationDate: input.publicationDate,
        source: input.source ?? null,
        author: input.author ?? null,
        mediaId: media.id,
        checksumSha256: media.checksumSha256,
        currentVersion: 1,
        accessibilityChecked: input.accessibilityChecked,
        accessibilityNotes: input.accessibilityNotes ?? null,
      })

      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el documento.')

      await repository.createVersion({
        documentId: row.id,
        version: 1,
        mediaId: media.id,
        checksumSha256: media.checksumSha256,
        notes: 'Versión inicial',
      })
      await repository.replaceSections(
        row.id,
        sections.map((section) => section.id),
      )
      await mediaService.setVisibility(media.id, 'public')
      await audit.record({
        actorUserId: actor.userId,
        action: 'document.created',
        entityType: 'documents',
        entityId: row.id,
        after: { title: row.title, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })

      return {
        document: await buildDocument(
          row,
          sections.map((section) => section.code),
        ),
        warnings: [
          ...(row.source === null || row.author === null ? ['missing_source_or_author'] : []),
        ],
      }
    },
    update: async (id: string, input: UpdateDocumentInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el documento.')

      if (input.accessibilityChecked === false) {
        throw new AppError('VALIDATION_ERROR', 'El checklist de accesibilidad es obligatorio.')
      }

      const slugChanged = input.slug !== undefined && input.slug !== current.slug
      if (slugChanged && (await repository.slugExists(input.slug ?? '', id))) {
        throw new AppError('CONFLICT', 'El slug del documento ya existe.')
      }

      if (input.transparencySectionCodes !== undefined) {
        const sections = await requireSections(input.transparencySectionCodes)
        await repository.replaceSections(
          id,
          sections.map((section) => section.id),
        )
      }

      const row = await repository.update(id, {
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.slug === undefined ? {} : { slug: input.slug }),
        ...(input.description === undefined ? {} : { description: input.description }),
        ...(input.documentType === undefined ? {} : { documentType: input.documentType }),
        ...(input.publicationDate === undefined ? {} : { publicationDate: input.publicationDate }),
        ...(input.source === undefined ? {} : { source: input.source }),
        ...(input.author === undefined ? {} : { author: input.author }),
        ...(input.accessibilityChecked === undefined
          ? {}
          : { accessibilityChecked: input.accessibilityChecked }),
        ...(input.accessibilityNotes === undefined
          ? {}
          : { accessibilityNotes: input.accessibilityNotes }),
      })

      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el documento.')

      if (slugChanged) {
        await repository.createRedirect(
          `/documentos/${current.slug}`,
          `/documentos/${input.slug ?? current.slug}`,
        )
      }

      await audit.record({
        actorUserId: actor.userId,
        action: 'document.updated',
        entityType: 'documents',
        entityId: id,
        after: { title: row.title, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })

      return documentWithSections(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el documento.')
      await repository.softDelete(id)
      await mediaService.setVisibility(row.mediaId, 'private')
      const versions = await repository.findVersions(id)
      await Promise.all(
        versions.map((version) => mediaService.setVisibility(version.mediaId, 'private')),
      )
      await audit.record({
        actorUserId: actor.userId,
        action: 'document.deleted',
        entityType: 'documents',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el documento.')
      if (row.deletedAt === null) return documentWithSections(row)

      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró el documento.')
      await mediaService.setVisibility(restored.mediaId, 'public')
      const versions = await repository.findVersions(id)
      await Promise.all(
        versions.map((version) => mediaService.setVisibility(version.mediaId, 'public')),
      )
      await audit.record({
        actorUserId: actor.userId,
        action: 'document.restored',
        entityType: 'documents',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return documentWithSections(restored)
    },
    versions: async (id: string): Promise<DocumentVersion[]> => {
      const document = await repository.findById(id)
      if (document === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el documento.')
      }
      const rows = await repository.findVersions(id)
      return rows.map(toVersion)
    },
    publicVersions: async (slug: string) => {
      const document = await repository.findBySlug(slug)
      if (document === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el documento.')
      }
      const rows = await repository.findVersions(document.id)
      return Promise.all(
        rows.map(async (row) => {
          const media = await mediaService.findById(row.mediaId)
          return {
            id: row.id,
            version: row.version,
            publishedAt: row.publishedAt.toISOString(),
            notes: row.notes,
            mediaOriginalName: media?.originalName ?? null,
          }
        }),
      )
    },
    addVersion: async (id: string, input: CreateDocumentVersionInput, actor: Actor) => {
      if (!input.accessibilityChecked) {
        throw new AppError('VALIDATION_ERROR', 'El checklist de accesibilidad es obligatorio.')
      }
      const document = await repository.findById(id)
      if (document === undefined) throw new AppError('NOT_FOUND', 'No se encontró el documento.')
      const media = await requireDocumentMedia(input.mediaId)
      const nextVersion = document.currentVersion + 1

      const version = await repository.createVersion({
        documentId: id,
        version: nextVersion,
        mediaId: media.id,
        checksumSha256: media.checksumSha256,
        notes: input.notes ?? null,
      })

      const updated = await repository.update(id, {
        mediaId: media.id,
        checksumSha256: media.checksumSha256,
        currentVersion: nextVersion,
        accessibilityChecked: input.accessibilityChecked,
        accessibilityNotes: input.accessibilityNotes ?? document.accessibilityNotes,
      })

      if (version === undefined || updated === undefined) {
        throw new AppError('INTERNAL_ERROR', 'No se pudo registrar la versión.')
      }

      await mediaService.setVisibility(media.id, 'public')
      await audit.record({
        actorUserId: actor.userId,
        action: 'document.version_added',
        entityType: 'documents',
        entityId: id,
        after: { version: nextVersion },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })

      return toVersion(version)
    },
    download: async (slug: string, version?: number) => {
      const document = await repository.findBySlug(slug)
      if (document === undefined) throw new AppError('NOT_FOUND', 'No se encontró el documento.')

      const mediaId =
        version === undefined
          ? document.mediaId
          : (await repository.findVersion(document.id, version))?.mediaId

      if (mediaId === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró la versión del documento.')
      }

      return mediaService.resolvePublicFile(mediaId)
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el documento.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id, `/documentos/${row.slug}`)
      await audit.record({
        actorUserId: actor.userId,
        action: 'document.purged',
        entityType: 'documents',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

function toVersion(row: {
  id: string
  documentId: string
  version: number
  mediaId: string
  checksumSha256: string
  notes: string | null
  publishedAt: Date
  createdAt: Date
  updatedAt: Date
}): DocumentVersion {
  return {
    id: row.id,
    documentId: row.documentId,
    version: row.version,
    mediaId: row.mediaId,
    checksumSha256: row.checksumSha256,
    notes: row.notes,
    publishedAt: row.publishedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export type DocumentsService = ReturnType<typeof createDocumentsService>
