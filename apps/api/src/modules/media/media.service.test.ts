/* eslint-disable @typescript-eslint/require-await */
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import { resolveMediaFile } from '../../core/files/media-storage.js'
import { createMediaService } from './media.service.js'

const actor = { userId: '123e4567-e89b-42d3-a456-426614174000' }
let tempDir: string | null = null

async function uploadDir(): Promise<string> {
  tempDir ??= await mkdtemp(join(tmpdir(), 'cpgmae-media-'))
  return tempDir
}

async function png(): Promise<Buffer> {
  return sharp({ create: { width: 4, height: 4, channels: 3, background: '#ffffff' } })
    .png()
    .toBuffer()
}

function pdf(): Buffer {
  return Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n')
}

function setup() {
  let created: Record<string, unknown> | undefined
  const repository = {
    create: vi.fn(async (values: Record<string, unknown>) => {
      created = {
        id: '223e4567-e89b-42d3-a456-426614174000',
        ...values,
        createdAt: new Date('2026-11-20T12:00:00.000Z'),
        updatedAt: new Date('2026-11-20T12:00:00.000Z'),
        deletedAt: null,
      }
      return created
    }),
    list: vi.fn(async () => ({ rows: created === undefined ? [] : [created], total: 1 })),
    findById: vi.fn(async () => created),
    findByIdIncludingDeleted: vi.fn(async () => created),
    update: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      if (created !== undefined) {
        Object.assign(created, patch, { updatedAt: new Date('2026-11-21T12:00:00.000Z') })
      }
      return created
    }),
    restore: vi.fn(async () => {
      if (created !== undefined) {
        created.deletedAt = null
        created.visibility = 'private'
      }
      return created
    }),
    softDelete: vi.fn(async () => created),
    setVisibility: vi.fn(async (_id: string, visibility: string) => {
      if (created !== undefined) created.visibility = visibility
    }),
    countByChecksum: vi.fn(async () => 0),
    findPublicDocumentsByIds: vi.fn(async () => [] as Array<Record<string, unknown>>),
    countPageNewsReferences: vi.fn(async () => 0),
    countDocumentReferences: vi.fn(async () => 0),
    countAllReferences: vi.fn(async () => 0),
    hardDelete: vi.fn(async () => created),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createMediaService({
    repository: repository as never,
    audit,
    uploadDir: tempDir ?? '',
  })
  return { service, repository, audit }
}

afterEach(async () => {
  if (tempDir !== null) await rm(tempDir, { recursive: true, force: true })
  tempDir = null
})

describe('servicio de medios', () => {
  it('sube una imagen, genera miniaturas y registra el medio', async () => {
    const dir = await uploadDir()
    const { service, audit } = setup()

    const result = await service.upload(
      { buffer: await png(), originalName: 'foto.png', mimeType: 'image/png', altText: 'Foto' },
      actor,
    )

    expect(result.media.kind).toBe('image')
    expect(result.media.width).toBe(4)
    expect(result.media.thumbnailKey).not.toBeNull()
    expect(result.warnings).toEqual([])
    await expect(readFile(resolveMediaFile(dir, result.media.storageKey))).resolves.toBeDefined()
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'media.uploaded' }))
  })

  it('exige texto alternativo en imágenes', async () => {
    await uploadDir()
    const { service } = setup()

    await expect(
      service.upload(
        { buffer: await png(), originalName: 'foto.png', mimeType: 'image/png' },
        actor,
      ),
    ).rejects.toThrow('alternativo')
  })

  it('acepta PDF y advierte checksum duplicado', async () => {
    await uploadDir()
    const { service, repository } = setup()
    repository.countByChecksum.mockResolvedValue(1)

    const result = await service.upload(
      {
        buffer: pdf(),
        originalName: 'informe.pdf',
        mimeType: 'application/pdf',
      },
      actor,
    )

    expect(result.media.kind).toBe('document')
    expect(result.warnings).toContain('duplicate_checksum')
  })

  it('rechaza archivos con tipo o extensión inválidos', async () => {
    await uploadDir()
    const { service } = setup()

    await expect(
      service.upload(
        { buffer: Buffer.from('no es un archivo'), originalName: 'x.png', mimeType: 'image/png' },
        actor,
      ),
    ).rejects.toThrow('no está permitido')

    await expect(
      service.upload(
        { buffer: await png(), originalName: 'foto.pdf', mimeType: 'image/png' },
        actor,
      ),
    ).rejects.toThrow('extensión')
  })

  it('sirve medios públicos y rechaza los privados', async () => {
    await uploadDir()
    const { service, repository } = setup()
    const uploaded = await service.upload(
      { buffer: await png(), originalName: 'foto.png', mimeType: 'image/png', altText: 'Foto' },
      actor,
    )

    await expect(service.resolvePublicFile(uploaded.media.id)).rejects.toThrow('No se encontró')

    repository.setVisibility.mockImplementation(async () => undefined)
    const created = await repository.findById()
    if (created === null || created === undefined) throw new Error('Falta el medio')
    created.visibility = 'public'

    const file = await service.resolvePublicFile(uploaded.media.id, 320)
    expect(file.mimeType).toBe('image/webp')
  })

  it('valida documentos públicos y bloquea cambios sobre medios referenciados', async () => {
    await uploadDir()
    const { service, repository } = setup()
    const uploaded = await service.upload(
      { buffer: pdf(), originalName: 'informe.pdf', mimeType: 'application/pdf' },
      actor,
    )

    repository.findPublicDocumentsByIds.mockResolvedValueOnce([{ id: uploaded.media.id }])
    await expect(service.validatePublicDocuments([uploaded.media.id])).resolves.toBeUndefined()

    repository.findPublicDocumentsByIds.mockResolvedValueOnce([])
    await expect(service.validatePublicDocuments([uploaded.media.id])).rejects.toThrow(
      'no son públicos',
    )

    repository.countPageNewsReferences.mockResolvedValueOnce(1)
    await expect(
      service.update(uploaded.media.id, { visibility: 'private' }, actor),
    ).rejects.toThrow('página o noticia')

    repository.countDocumentReferences.mockResolvedValueOnce(1)
    await expect(service.delete(uploaded.media.id, actor)).rejects.toThrow('Transparencia')
  })

  it('impide eliminar medios referenciados y lista medios', async () => {
    await uploadDir()
    const { service, repository } = setup()
    const uploaded = await service.upload(
      { buffer: pdf(), originalName: 'informe.pdf', mimeType: 'application/pdf' },
      actor,
    )

    repository.countDocumentReferences.mockResolvedValue(1)
    await expect(service.delete(uploaded.media.id, actor)).rejects.toThrow('Transparencia')

    const list = await service.list({ page: 1, pageSize: 20, includeDeleted: true })
    expect(list.meta.total).toBe(1)
    expect(repository.list).toHaveBeenCalledWith(expect.objectContaining({ includeDeleted: true }))
  })

  it('actualiza metadatos y visibilidad del medio', async () => {
    await uploadDir()
    const { service, audit } = setup()
    const uploaded = await service.upload(
      { buffer: await png(), originalName: 'foto.png', mimeType: 'image/png', altText: 'Foto' },
      actor,
    )

    const updated = await service.update(
      uploaded.media.id,
      { altText: '  Nueva descripción  ', visibility: 'public' },
      actor,
    )

    expect(updated.altText).toBe('Nueva descripción')
    expect(updated.visibility).toBe('public')
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'media.updated' }))
  })

  it('impide publicar una imagen sin texto alternativo', async () => {
    await uploadDir()
    const { service } = setup()
    const uploaded = await service.upload(
      { buffer: await png(), originalName: 'foto.png', mimeType: 'image/png', altText: 'Foto' },
      actor,
    )

    await expect(
      service.update(uploaded.media.id, { altText: '   ', visibility: 'public' }, actor),
    ).rejects.toThrow('texto alternativo')
  })

  it('resuelve la descarga administrativa de medios privados y eliminados', async () => {
    const dir = await uploadDir()
    const { service, repository } = setup()
    const uploaded = await service.upload(
      { buffer: pdf(), originalName: 'informe.pdf', mimeType: 'application/pdf' },
      actor,
    )

    const file = await service.resolveAdminFile(uploaded.media.id)
    expect(file.mimeType).toBe('application/pdf')
    expect(file.downloadName).toBe('informe.pdf')
    await expect(readFile(resolveMediaFile(dir, uploaded.media.storageKey))).resolves.toBeDefined()

    const row = await repository.findByIdIncludingDeleted()
    if (row === undefined) throw new Error('Falta el medio')
    row.deletedAt = new Date('2026-11-21T12:00:00.000Z')

    await expect(service.resolveAdminFile(uploaded.media.id)).resolves.toMatchObject({
      downloadName: 'informe.pdf',
    })

    repository.findByIdIncludingDeleted.mockResolvedValueOnce(undefined)
    await expect(service.resolveAdminFile(uploaded.media.id)).rejects.toThrow('No se encontró')
  })

  it('restaura un medio eliminado y lo deja privado', async () => {
    await uploadDir()
    const { service, repository, audit } = setup()
    const uploaded = await service.upload(
      { buffer: pdf(), originalName: 'informe.pdf', mimeType: 'application/pdf' },
      actor,
    )

    const row = await repository.findById()
    if (row === undefined) throw new Error('Falta el medio')
    row.deletedAt = new Date('2026-11-21T12:00:00.000Z')

    const restored = await service.restore(uploaded.media.id, actor)

    expect(restored.deletedAt).toBeNull()
    expect(restored.visibility).toBe('private')
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'media.restored' }))
  })

  it('guarda metadatos de documento y exige accesibilidad para publicarlo', async () => {
    await uploadDir()
    const { service } = setup()
    const uploaded = await service.upload(
      {
        buffer: pdf(),
        originalName: 'informe.pdf',
        mimeType: 'application/pdf',
        title: 'Informe de gestión',
        description: 'Resumen anual.',
        documentType: 'informe',
        publicationDate: '2026-01-15',
      },
      actor,
    )

    expect(uploaded.media).toMatchObject({
      kind: 'document',
      title: 'Informe de gestión',
      description: 'Resumen anual.',
      documentType: 'informe',
      publicationDate: '2026-01-15',
      accessibilityChecked: false,
    })
    await expect(
      service.update(uploaded.media.id, { visibility: 'public' }, actor),
    ).rejects.toThrow('accesibilidad')

    const updated = await service.update(
      uploaded.media.id,
      { visibility: 'public', accessibilityChecked: true },
      actor,
    )
    expect(updated.visibility).toBe('public')
    expect(updated.accessibilityChecked).toBe(true)
  })

  describe('servicio de medios — eliminación definitiva', () => {
    it('exige retirar y bloquea medios referenciados', async () => {
      const dir = await uploadDir()
      const { service, repository } = setup()
      const uploaded = await service.upload(
        { buffer: await png(), originalName: 'foto.png', mimeType: 'image/png', altText: 'Foto' },
        actor,
      )
      const row = await repository.findByIdIncludingDeleted()
      if (row === undefined) throw new Error('Falta el medio')
      row.deletedAt = new Date('2026-11-21T12:00:00.000Z')

      repository.countAllReferences.mockResolvedValueOnce(1)
      await expect(service.permanentDelete(uploaded.media.id, actor)).rejects.toThrow('en uso')

      repository.countAllReferences.mockResolvedValueOnce(0)
      await expect(service.permanentDelete(uploaded.media.id, actor)).resolves.toBeUndefined()
      expect(repository.hardDelete).toHaveBeenCalledWith(uploaded.media.id)
      await expect(readFile(resolveMediaFile(dir, uploaded.media.storageKey))).rejects.toThrow()
    })
  })
})
