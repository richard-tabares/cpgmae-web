/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import { createContractsService } from './contracts.service.js'

const CONTRACT_ID = '123e4567-e89b-42d3-a456-426614174000'
const DOCUMENT_ID = '223e4567-e89b-42d3-a456-426614174000'
const MEDIA_ID = '423e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '523e4567-e89b-42d3-a456-426614174000' }

function contractRow(overrides: Record<string, unknown> = {}) {
  return {
    id: CONTRACT_ID,
    contractType: 'contrato',
    number: 'CT-1',
    object: 'Objeto',
    contractor: 'Proveedor',
    contractorDocument: null,
    value: '1000.00',
    modality: null,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    status: 'celebrado',
    secopUrl: null,
    slug: 'contrato',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function documentRow(overrides: Record<string, unknown> = {}) {
  return {
    id: DOCUMENT_ID,
    contractId: CONTRACT_ID,
    mediaId: MEDIA_ID,
    documentType: 'contrato',
    title: 'Documento',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function mediaRow(overrides: Record<string, unknown> = {}) {
  return {
    mediaOriginalName: 'contrato.pdf',
    mediaMimeType: 'application/pdf',
    mediaSizeBytes: 1024,
    ...overrides,
  }
}

function setup() {
  let contract: Record<string, unknown> = contractRow()
  const documents: Record<string, unknown>[] = []
  const repository = {
    list: vi.fn(async () => ({ rows: [contract], total: 1 })),
    findById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => contract),
    findBySlug: vi.fn(async (): Promise<Record<string, unknown> | undefined> => contract),
    numberExists: vi.fn(async () => false),
    slugExists: vi.fn(async () => false),
    isUrlReserved: vi.fn(async () => false),
    create: vi.fn(async (values: Record<string, unknown>) => {
      contract = contractRow(values)
      return contract
    }),
    update: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      contract = { ...contract, ...patch }
      return contract
    }),
    softDelete: vi.fn(async () => {
      contract = { ...contract, deletedAt: new Date() }
      return contract
    }),
    restore: vi.fn(async () => {
      contract = { ...contract, deletedAt: null }
      return contract
    }),
    createRedirect: vi.fn(async () => undefined),
    documentsFor: vi.fn(async () => documents),
    findDocumentById: vi.fn(async (id: string): Promise<Record<string, unknown> | undefined> =>
      documents.find((document) => document.id === id),
    ),
    createDocument: vi.fn(async (values: Record<string, unknown>) => {
      const row = documentRow(values)
      documents.push(row)
      return row
    }),
    softDeleteDocument: vi.fn(async () => undefined),
    documentWithMedia: vi.fn(async () => ({ ...documentRow(documents[0]), ...mediaRow() })),
  }
  const mediaService = {
    findById: vi.fn(async () => ({ id: MEDIA_ID, kind: 'document' })),
    setVisibility: vi.fn(async () => undefined),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createContractsService({
    repository: repository as never,
    mediaService: mediaService as unknown as MediaService,
    audit,
  })
  return { service, repository, mediaService, documents }
}

const input = {
  contractType: 'contrato' as const,
  number: 'CT-1',
  object: 'Objeto',
  contractor: 'Proveedor',
  value: '1000.00',
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  status: 'celebrado' as const,
  slug: 'contrato',
}

describe('servicio de contratos', () => {
  it('crea contratos con detalle y lista pública', async () => {
    const { service } = setup()
    await expect(service.create(input, actor)).resolves.toMatchObject({
      url: '/contratacion/contrato',
      documents: [],
    })
    expect((await service.listPublic({ page: 1, pageSize: 20 })).items).toHaveLength(1)
  })

  it('rechaza números, slugs y fechas inválidas', async () => {
    const { service, repository } = setup()
    repository.numberExists.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('número')
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('slug')
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('reservada')
    await expect(
      service.create({ ...input, startDate: '2026-12-31', endDate: '2026-01-01' }, actor),
    ).rejects.toThrow('posterior')
  })

  it('actualiza con 301, protege eliminados y restaura', async () => {
    const { service, repository } = setup()
    await expect(service.update(CONTRACT_ID, { slug: 'contrato-2' }, actor)).resolves.toMatchObject(
      {
        slug: 'contrato-2',
      },
    )
    expect(repository.createRedirect).toHaveBeenCalledWith(
      '/contratacion/contrato',
      '/contratacion/contrato-2',
    )
    repository.findById.mockResolvedValueOnce(contractRow({ deletedAt: new Date() }))
    await expect(service.update(CONTRACT_ID, { object: 'X' }, actor)).rejects.toThrow('eliminado')
    await expect(service.delete(CONTRACT_ID, actor)).resolves.toBeUndefined()
    await expect(service.restore(CONTRACT_ID, actor)).resolves.toMatchObject({ id: CONTRACT_ID })
    repository.findById.mockResolvedValueOnce(contractRow({ deletedAt: new Date() }))
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.restore(CONTRACT_ID, actor)).rejects.toThrow('reasignada')
  })

  it('asocia y elimina documentos contractuales', async () => {
    const { service, repository, mediaService } = setup()
    const document = await service.addDocument(
      CONTRACT_ID,
      { mediaId: MEDIA_ID, documentType: 'contrato', title: 'Contrato' },
      actor,
    )
    expect(document.mediaOriginalName).toBe('contrato.pdf')
    expect(mediaService.setVisibility).toHaveBeenCalledWith(MEDIA_ID, 'public')
    await expect(service.removeDocument(CONTRACT_ID, document.id, actor)).resolves.toBeUndefined()
    repository.findDocumentById.mockResolvedValueOnce(undefined)
    await expect(service.removeDocument(CONTRACT_ID, DOCUMENT_ID, actor)).rejects.toThrow(
      'No se encontró',
    )
    mediaService.findById.mockResolvedValueOnce({ id: MEDIA_ID, kind: 'image' })
    await expect(
      service.addDocument(
        CONTRACT_ID,
        { mediaId: MEDIA_ID, documentType: 'contrato', title: 'Contrato' },
        actor,
      ),
    ).rejects.toThrow('archivo')
  })

  it('consulta contratos inexistentes', async () => {
    const { service, repository } = setup()
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.getById(CONTRACT_ID)).rejects.toThrow('No se encontró')
    repository.findBySlug.mockResolvedValueOnce(undefined)
    await expect(service.getBySlug('no-existe')).rejects.toThrow('No se encontró')
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(
      service.addDocument(
        CONTRACT_ID,
        { mediaId: MEDIA_ID, documentType: 'contrato', title: 'Contrato' },
        actor,
      ),
    ).rejects.toThrow('No se encontró')
  })
})
