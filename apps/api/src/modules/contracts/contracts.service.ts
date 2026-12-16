import type {
  Contract,
  ContractDetail,
  ContractDocument,
  ContractListQuery,
  CreateContractDocumentInput,
  CreateContractInput,
  PublicContractListQuery,
  UpdateContractInput,
} from '@cpgmae/contracts/mission'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createContractsRepository } from './contracts.repository.js'

type ContractsRepository = ReturnType<typeof createContractsRepository>
type ContractRow = NonNullable<Awaited<ReturnType<ContractsRepository['findById']>>>
type DocumentRow = Awaited<ReturnType<ContractsRepository['documentsFor']>>[number]

export function contractPath(slug: string): string {
  return `/contratacion/${slug}`
}

export function createContractsService({
  repository,
  mediaService,
  audit,
}: {
  repository: ContractsRepository
  mediaService: MediaService
  audit: AuditService
}) {
  function toContract(row: ContractRow): Contract {
    return {
      id: row.id,
      contractType: row.contractType as Contract['contractType'],
      number: row.number,
      object: row.object,
      contractor: row.contractor,
      contractorDocument: row.contractorDocument,
      value: row.value,
      modality: row.modality,
      startDate: row.startDate,
      endDate: row.endDate,
      status: row.status as Contract['status'],
      secopUrl: row.secopUrl,
      slug: row.slug,
      url: contractPath(row.slug),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt?.toISOString() ?? null,
    }
  }

  function toDocument(row: DocumentRow): ContractDocument {
    return {
      id: row.id,
      contractId: row.contractId,
      mediaId: row.mediaId,
      documentType: row.documentType ?? '',
      title: row.title ?? row.mediaOriginalName,
      mediaOriginalName: row.mediaOriginalName,
      mediaMimeType: row.mediaMimeType,
      mediaSizeBytes: Number(row.mediaSizeBytes),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  async function detail(row: ContractRow): Promise<ContractDetail> {
    const documents = await repository.documentsFor(row.id)
    return { ...toContract(row), documents: documents.map(toDocument) }
  }

  async function assertSlugAvailable(slug: string, exceptId?: string) {
    if (await repository.slugExists(slug, exceptId)) {
      throw new AppError('CONFLICT', 'El slug del contrato ya existe.')
    }
    if (await repository.isUrlReserved(contractPath(slug), exceptId)) {
      throw new AppError('CONFLICT', 'La URL ya está reservada.')
    }
  }

  async function assertNumberAvailable(number: string, exceptId?: string) {
    if (await repository.numberExists(number, exceptId)) {
      throw new AppError('CONFLICT', 'El número del contrato ya existe.')
    }
  }

  function assertDates(startDate: string | null | undefined, endDate: string | null | undefined) {
    if (
      startDate !== null &&
      startDate !== undefined &&
      endDate !== null &&
      endDate !== undefined
    ) {
      if (endDate < startDate) {
        throw new AppError('VALIDATION_ERROR', 'La fecha fin debe ser posterior al inicio.')
      }
    }
  }

  return {
    listAdmin: async (query: ContractListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        contractType: query.contractType,
        status: query.status,
        dateFrom: query.dateFrom,
        dateTo: query.dateTo,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toContract), meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicContractListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        contractType: query.contractType,
        status: query.status,
        dateFrom: query.dateFrom,
        dateTo: query.dateTo,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toContract), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el contrato.')
      return detail(row)
    },
    getBySlug: async (slug: string) => {
      const row = await repository.findBySlug(slug)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el contrato.')
      return detail(row)
    },
    create: async (input: CreateContractInput, actor: Actor) => {
      await assertNumberAvailable(input.number)
      await assertSlugAvailable(input.slug)
      assertDates(input.startDate, input.endDate)
      const row = await repository.create({
        contractType: input.contractType,
        number: input.number,
        object: input.object,
        contractor: input.contractor,
        contractorDocument: input.contractorDocument ?? null,
        value: input.value,
        modality: input.modality ?? null,
        startDate: input.startDate ?? null,
        endDate: input.endDate ?? null,
        status: input.status,
        secopUrl: input.secopUrl ?? null,
        slug: input.slug,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el contrato.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'contract.created',
        entityType: 'contracts',
        entityId: row.id,
        after: { number: row.number, slug: row.slug },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return detail(row)
    },
    update: async (id: string, input: UpdateContractInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el contrato.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'El contrato está eliminado; restáuralo antes de editarlo.')
      }
      if (input.number !== undefined && input.number !== current.number) {
        await assertNumberAvailable(input.number, id)
      }
      const nextSlug = input.slug ?? current.slug
      if (nextSlug !== current.slug) await assertSlugAvailable(nextSlug, id)
      assertDates(
        input.startDate === undefined ? current.startDate : input.startDate,
        input.endDate === undefined ? current.endDate : input.endDate,
      )
      const row = await repository.update(id, {
        ...(input.contractType === undefined ? {} : { contractType: input.contractType }),
        ...(input.number === undefined ? {} : { number: input.number }),
        ...(input.object === undefined ? {} : { object: input.object }),
        ...(input.contractor === undefined ? {} : { contractor: input.contractor }),
        ...(input.contractorDocument === undefined
          ? {}
          : { contractorDocument: input.contractorDocument }),
        ...(input.value === undefined ? {} : { value: input.value }),
        ...(input.modality === undefined ? {} : { modality: input.modality }),
        ...(input.startDate === undefined ? {} : { startDate: input.startDate }),
        ...(input.endDate === undefined ? {} : { endDate: input.endDate }),
        ...(input.status === undefined ? {} : { status: input.status }),
        ...(input.secopUrl === undefined ? {} : { secopUrl: input.secopUrl }),
        ...(input.slug === undefined ? {} : { slug: input.slug }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el contrato.')
      if (nextSlug !== current.slug) {
        await repository.createRedirect(contractPath(current.slug), contractPath(nextSlug))
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'contract.updated',
        entityType: 'contracts',
        entityId: id,
        after: { number: row.number, slug: row.slug, status: row.status },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return detail(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el contrato.')
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'contract.deleted',
        entityType: 'contracts',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el contrato.')
      if (row.deletedAt === null) return detail(row)
      if (await repository.slugExists(row.slug, id)) {
        throw new AppError('CONFLICT', 'La URL del contrato fue reasignada.')
      }
      if (await repository.isUrlReserved(contractPath(row.slug), id)) {
        throw new AppError('CONFLICT', 'La URL del contrato fue reasignada.')
      }
      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró el contrato.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'contract.restored',
        entityType: 'contracts',
        entityId: id,
        after: { deleted: false },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return detail(restored)
    },
    addDocument: async (contractId: string, input: CreateContractDocumentInput, actor: Actor) => {
      const contract = await repository.findById(contractId)
      if (contract === undefined || contract.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró el contrato.')
      }
      const media = await mediaService.findById(input.mediaId)
      if (media === undefined || media.kind !== 'document') {
        throw new AppError(
          'VALIDATION_ERROR',
          'El documento contractual debe ser un archivo válido.',
        )
      }
      const row = await repository.createDocument({
        contractId,
        mediaId: media.id,
        documentType: input.documentType,
        title: input.title,
      })
      if (row === undefined) {
        throw new AppError('INTERNAL_ERROR', 'No se pudo asociar el documento.')
      }
      await mediaService.setVisibility(media.id, 'public')
      const withMedia = await repository.documentWithMedia(row.id)
      if (withMedia === undefined) {
        throw new AppError('INTERNAL_ERROR', 'No se pudo asociar el documento.')
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'contract_document.created',
        entityType: 'contract_documents',
        entityId: row.id,
        after: { contractId, mediaId: media.id },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toDocument(withMedia)
    },
    removeDocument: async (contractId: string, documentId: string, actor: Actor) => {
      const contract = await repository.findById(contractId)
      if (contract === undefined) throw new AppError('NOT_FOUND', 'No se encontró el contrato.')
      const row = await repository.findDocumentById(documentId)
      if (row === undefined || row.contractId !== contractId || row.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró el documento contractual.')
      }
      await repository.softDeleteDocument(documentId)
      await audit.record({
        actorUserId: actor.userId,
        action: 'contract_document.deleted',
        entityType: 'contract_documents',
        entityId: documentId,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el contrato.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id, contractPath(row.slug))
      await audit.record({
        actorUserId: actor.userId,
        action: 'contract.purged',
        entityType: 'contracts',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type ContractsService = ReturnType<typeof createContractsService>
