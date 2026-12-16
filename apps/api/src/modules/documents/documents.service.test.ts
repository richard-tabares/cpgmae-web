/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import { createDocumentsService } from './documents.service.js'

const DOC_ID = '123e4567-e89b-42d3-a456-426614174000'
const MEDIA_ID = '223e4567-e89b-42d3-a456-426614174000'
const SECTION_ID = '323e4567-e89b-42d3-a456-426614174000'
const CHECKSUM = 'a'.repeat(64)
const actor = { userId: '423e4567-e89b-42d3-a456-426614174000' }

function documentRow(overrides: Record<string, unknown> = {}) {
  return {
    id: DOC_ID,
    title: 'Informe',
    slug: 'informe',
    description: 'Descripción',
    documentType: 'informe',
    publicationDate: '2026-01-15',
    source: null,
    author: null,
    mediaId: MEDIA_ID,
    checksumSha256: CHECKSUM,
    currentVersion: 1,
    accessibilityChecked: true,
    accessibilityNotes: null,
    createdAt: new Date('2026-11-20T12:00:00.000Z'),
    updatedAt: new Date('2026-11-20T12:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function versionRow(overrides: Record<string, unknown> = {}) {
  return {
    id: '523e4567-e89b-42d3-a456-426614174000',
    documentId: DOC_ID,
    version: 1,
    mediaId: MEDIA_ID,
    checksumSha256: CHECKSUM,
    notes: null,
    publishedAt: new Date('2026-11-20T12:00:00.000Z'),
    createdAt: new Date('2026-11-20T12:00:00.000Z'),
    updatedAt: new Date('2026-11-20T12:00:00.000Z'),
    ...overrides,
  }
}

function setup() {
  let row: Record<string, unknown> = documentRow()
  const repository = {
    list: vi.fn(async () => ({ rows: [row], total: 1 })),
    findById: vi.fn(async () => row),
    findBySlug: vi.fn(async () => row),
    create: vi.fn(async (values: Record<string, unknown>) => {
      row = documentRow(values)
      return row
    }),
    update: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      row = { ...row, ...patch, updatedAt: new Date() }
      return row
    }),
    softDelete: vi.fn(async () => {
      row = { ...row, deletedAt: new Date() }
      return row
    }),
    restore: vi.fn(async () => {
      row = { ...row, deletedAt: null }
      return row
    }),
    hardDelete: vi.fn(async () => row),
    createVersion: vi.fn(async (values: Record<string, unknown>) => versionRow(values)),
    findVersions: vi.fn(async () => [versionRow()]),
    findVersion: vi.fn(async () => versionRow()),
    findSectionsByCodes: vi.fn(async (codes: string[]) =>
      codes.map((code) => ({ id: SECTION_ID, code })),
    ),
    replaceSections: vi.fn(async () => undefined),
    sectionCodesFor: vi.fn(async () => [{ documentId: DOC_ID, code: 'normatividad' }]),
    slugExists: vi.fn(async () => false),
    createRedirect: vi.fn(async () => undefined),
  }
  const mediaService = {
    findById: vi.fn(async () => ({
      id: MEDIA_ID,
      kind: 'document',
      checksumSha256: CHECKSUM,
    })),
    setVisibility: vi.fn(async () => undefined),
    resolvePublicFile: vi.fn(async () => ({
      path: '/tmp/informe.pdf',
      mimeType: 'application/pdf',
      downloadName: 'informe.pdf',
    })),
  } as unknown as MediaService
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createDocumentsService({
    repository: repository as never,
    mediaService,
    audit,
  })
  return { service, repository, mediaService, audit }
}

const input = {
  title: 'Informe',
  slug: 'informe',
  description: 'Descripción',
  documentType: 'informe',
  publicationDate: '2026-01-15',
  mediaId: MEDIA_ID,
  accessibilityChecked: true,
  transparencySectionCodes: ['normatividad'],
}

describe('servicio de documentos', () => {
  it('crea un documento con versión, sección y advertencias', async () => {
    const { service, repository, mediaService, audit } = setup()
    const result = await service.create(input, actor)

    expect(result.document.transparencySectionCodes).toEqual(['normatividad'])
    expect(result.warnings).toContain('missing_source_or_author')
    expect(repository.createVersion).toHaveBeenCalled()
    expect(mediaService.setVisibility).toHaveBeenCalledWith(MEDIA_ID, 'public')
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'document.created' }),
    )
  })

  it('rechaza documentos sin checklist, slug duplicado o sección inválida', async () => {
    const { service, repository } = setup()
    await expect(service.create({ ...input, accessibilityChecked: false }, actor)).rejects.toThrow(
      'accesibilidad',
    )

    repository.slugExists.mockResolvedValue(true)
    await expect(service.create(input, actor)).rejects.toThrow('slug')

    repository.slugExists.mockResolvedValue(false)
    repository.findSectionsByCodes.mockResolvedValue([])
    await expect(service.create(input, actor)).rejects.toThrow('secciones')
  })

  it('actualiza el slug y crea una redirección', async () => {
    const { service, repository } = setup()
    const document = await service.update(DOC_ID, { slug: 'informe-2026' }, actor)
    expect(document.slug).toBe('informe-2026')
    expect(repository.createRedirect).toHaveBeenCalledWith(
      '/documentos/informe',
      '/documentos/informe-2026',
    )
  })

  it('agrega versiones y actualiza el checklist', async () => {
    const { service, repository } = setup()
    const version = await service.addVersion(
      DOC_ID,
      { mediaId: MEDIA_ID, accessibilityChecked: true, notes: 'Corrección' },
      actor,
    )
    expect(version.version).toBe(2)
    expect(repository.update).toHaveBeenCalledWith(
      DOC_ID,
      expect.objectContaining({ currentVersion: 2 }),
    )
  })

  it('elimina y restaura con visibilidad del medio', async () => {
    const { service, mediaService } = setup()
    await service.delete(DOC_ID, actor)
    expect(mediaService.setVisibility).toHaveBeenCalledWith(MEDIA_ID, 'private')

    await service.restore(DOC_ID, actor)
    expect(mediaService.setVisibility).toHaveBeenCalledWith(MEDIA_ID, 'public')
  })

  it('lista versiones y resuelve descargas', async () => {
    const { service } = setup()
    expect(await service.versions(DOC_ID)).toHaveLength(1)
    expect(await service.download('informe')).toEqual(
      expect.objectContaining({ mimeType: 'application/pdf' }),
    )
    expect(await service.download('informe', 1)).toEqual(
      expect.objectContaining({ path: '/tmp/informe.pdf' }),
    )
  })

describe('servicio de documentos — eliminación definitiva', () => {
  it('purga un documento retirado con su URL', async () => {
    const { service, repository, audit } = setup()
    await expect(service.permanentDelete(DOC_ID, actor)).rejects.toThrow('retira')

    repository.findById.mockResolvedValueOnce(documentRow({ deletedAt: new Date() }))
    await expect(service.permanentDelete(DOC_ID, actor)).resolves.toBeUndefined()
    expect(repository.hardDelete).toHaveBeenCalledWith(DOC_ID, '/documentos/informe')
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'document.purged' }),
    )
  })
})

})
