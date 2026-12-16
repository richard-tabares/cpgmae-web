import type {
  CreateDatasetInput,
  CreateDatasetResourceInput,
  Dataset,
  DatasetDetail,
  DatasetListQuery,
  DatasetResource,
  PublicDatasetListQuery,
  UpdateDatasetInput,
  UpdateDatasetResourceInput,
} from '@cpgmae/contracts/mission'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createDatasetsRepository } from './datasets.repository.js'

type DatasetsRepository = ReturnType<typeof createDatasetsRepository>
type DatasetRow = NonNullable<Awaited<ReturnType<DatasetsRepository['findById']>>>
type ResourceRow = Awaited<ReturnType<DatasetsRepository['resourcesFor']>>[number]

export function datasetPath(slug: string): string {
  return `/datos-abiertos/${slug}`
}

export function createDatasetsService({
  repository,
  mediaService,
  audit,
}: {
  repository: DatasetsRepository
  mediaService: MediaService
  audit: AuditService
}) {
  function toDataset(row: DatasetRow): Dataset {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      formats: row.formats,
      license: row.license,
      datosGovUrl: row.datosGovUrl,
      publicationDate: row.publicationDate,
      url: datasetPath(row.slug),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt?.toISOString() ?? null,
    }
  }

  function toResource(row: ResourceRow): DatasetResource {
    return {
      id: row.id,
      datasetId: row.datasetId,
      name: row.name,
      format: row.format,
      mediaId: row.mediaId,
      url: row.url,
      mediaOriginalName: row.mediaOriginalName,
      mediaMimeType: row.mediaMimeType,
      mediaSizeBytes: row.mediaSizeBytes === null ? null : Number(row.mediaSizeBytes),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  async function detail(row: DatasetRow): Promise<DatasetDetail> {
    const resources = await repository.resourcesFor(row.id)
    return { ...toDataset(row), resources: resources.map(toResource) }
  }

  async function assertSlug(slug: string, exceptId?: string) {
    if (await repository.slugExists(slug, exceptId)) {
      throw new AppError('CONFLICT', 'El slug del dataset ya existe.')
    }
    if (await repository.isUrlReserved(datasetPath(slug), exceptId)) {
      throw new AppError('CONFLICT', 'La URL del dataset ya está reservada.')
    }
  }

  async function assertMedia(mediaId: string | null | undefined) {
    if (mediaId == null) return
    const media = await mediaService.findById(mediaId)
    if (media === undefined || media.kind !== 'document') {
      throw new AppError('VALIDATION_ERROR', 'El recurso debe ser un documento válido.')
    }
    await mediaService.setVisibility(mediaId, 'public')
  }

  return {
    listAdmin: async (query: DatasetListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        format: query.format,
        year: query.year,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toDataset), meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicDatasetListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        format: query.format,
        year: query.year,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toDataset), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el dataset.')
      return detail(row)
    },
    getBySlug: async (slug: string) => {
      const row = await repository.findBySlug(slug)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el dataset.')
      return detail(row)
    },
    create: async (input: CreateDatasetInput, actor: Actor) => {
      await assertSlug(input.slug)
      const row = await repository.create({
        name: input.name,
        slug: input.slug,
        description: input.description ?? null,
        formats: input.formats,
        license: input.license,
        datosGovUrl: input.datosGovUrl ?? null,
        publicationDate: input.publicationDate ?? null,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el dataset.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'dataset.created',
        entityType: 'datasets',
        entityId: row.id,
        after: { name: row.name, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return detail(row)
    },
    update: async (id: string, input: UpdateDatasetInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el dataset.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'El dataset está eliminado; restáuralo antes de editarlo.')
      }
      const nextSlug = input.slug ?? current.slug
      if (nextSlug !== current.slug) await assertSlug(nextSlug, id)
      const row = await repository.update(id, {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.description === undefined ? {} : { description: input.description }),
        ...(input.formats === undefined ? {} : { formats: input.formats }),
        ...(input.license === undefined ? {} : { license: input.license }),
        ...(input.datosGovUrl === undefined ? {} : { datosGovUrl: input.datosGovUrl }),
        ...(input.publicationDate === undefined ? {} : { publicationDate: input.publicationDate }),
        ...(input.slug === undefined ? {} : { slug: input.slug }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el dataset.')
      if (nextSlug !== current.slug) {
        await repository.createRedirect(datasetPath(current.slug), datasetPath(nextSlug))
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'dataset.updated',
        entityType: 'datasets',
        entityId: id,
        after: { name: row.name, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return detail(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el dataset.')
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'dataset.deleted',
        entityType: 'datasets',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el dataset.')
      if (row.deletedAt === null) return detail(row)
      if (await repository.slugExists(row.slug, id)) {
        throw new AppError('CONFLICT', 'La URL del dataset fue reasignada.')
      }
      if (await repository.isUrlReserved(datasetPath(row.slug), id)) {
        throw new AppError('CONFLICT', 'La URL del dataset fue reasignada.')
      }
      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró el dataset.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'dataset.restored',
        entityType: 'datasets',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return detail(restored)
    },
    addResource: async (datasetId: string, input: CreateDatasetResourceInput, actor: Actor) => {
      const dataset = await repository.findById(datasetId)
      if (dataset === undefined || dataset.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró el dataset.')
      }
      if (input.mediaId == null && input.url == null) {
        throw new AppError('VALIDATION_ERROR', 'El recurso debe tener archivo o enlace.')
      }
      await assertMedia(input.mediaId)
      const row = await repository.createResource({
        datasetId,
        name: input.name,
        format: input.format,
        mediaId: input.mediaId ?? null,
        url: input.url ?? null,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el recurso.')
      const withMedia = await repository.resourceWithMedia(row.id)
      if (withMedia === undefined)
        throw new AppError('INTERNAL_ERROR', 'No se pudo crear el recurso.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'dataset_resource.created',
        entityType: 'dataset_resources',
        entityId: row.id,
        after: { datasetId, format: row.format },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toResource(withMedia)
    },
    updateResource: async (
      datasetId: string,
      resourceId: string,
      input: UpdateDatasetResourceInput,
      actor: Actor,
    ) => {
      const dataset = await repository.findById(datasetId)
      if (dataset === undefined || dataset.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró el dataset.')
      }
      const current = await repository.findResourceById(resourceId)
      if (current === undefined || current.datasetId !== datasetId || current.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró el recurso del dataset.')
      }
      const nextMediaId = input.mediaId === undefined ? current.mediaId : input.mediaId
      const nextUrl = input.url === undefined ? current.url : input.url
      if (nextMediaId === null && nextUrl === null) {
        throw new AppError('VALIDATION_ERROR', 'El recurso debe tener archivo o enlace.')
      }
      if (input.mediaId !== undefined && input.mediaId !== current.mediaId) {
        await assertMedia(input.mediaId)
      }
      const row = await repository.updateResource(resourceId, {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.format === undefined ? {} : { format: input.format }),
        ...(input.mediaId === undefined ? {} : { mediaId: input.mediaId }),
        ...(input.url === undefined ? {} : { url: input.url }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el recurso.')
      const withMedia = await repository.resourceWithMedia(row.id)
      if (withMedia === undefined) throw new AppError('NOT_FOUND', 'No se encontró el recurso.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'dataset_resource.updated',
        entityType: 'dataset_resources',
        entityId: resourceId,
        after: { datasetId, format: row.format },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toResource(withMedia)
    },
    removeResource: async (datasetId: string, resourceId: string, actor: Actor) => {
      const dataset = await repository.findById(datasetId)
      if (dataset === undefined) throw new AppError('NOT_FOUND', 'No se encontró el dataset.')
      const row = await repository.findResourceById(resourceId)
      if (row === undefined || row.datasetId !== datasetId || row.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró el recurso del dataset.')
      }
      await repository.softDeleteResource(resourceId)
      await audit.record({
        actorUserId: actor.userId,
        action: 'dataset_resource.deleted',
        entityType: 'dataset_resources',
        entityId: resourceId,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el dataset.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id, datasetPath(row.slug))
      await audit.record({
        actorUserId: actor.userId,
        action: 'dataset.purged',
        entityType: 'datasets',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type DatasetsService = ReturnType<typeof createDatasetsService>
