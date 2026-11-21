/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import { createGalleriesService } from './galleries.service.js'

const GALLERY_ID = '123e4567-e89b-42d3-a456-426614174000'
const ITEM_ID = '223e4567-e89b-42d3-a456-426614174000'
const MEDIA_ID = '423e4567-e89b-42d3-a456-426614174000'
const CHILD_ID = '623e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '523e4567-e89b-42d3-a456-426614174000' }

function galleryRow(overrides: Record<string, unknown> = {}) {
  return {
    id: GALLERY_ID,
    title: 'Galería',
    slug: 'galeria',
    description: null,
    coverMediaId: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function itemRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ITEM_ID,
    galleryId: GALLERY_ID,
    mediaId: MEDIA_ID,
    altText: 'Foto',
    caption: null,
    credit: null,
    position: 0,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

function setup() {
  let gallery: Record<string, unknown> = galleryRow()
  const items: Record<string, unknown>[] = [itemRow()]
  const repository = {
    list: vi.fn(async () => ({ rows: [gallery], total: 1 })),
    findById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => gallery),
    findBySlug: vi.fn(async (): Promise<Record<string, unknown> | undefined> => gallery),
    create: vi.fn(async (values: Record<string, unknown>) => {
      gallery = galleryRow(values)
      return gallery
    }),
    update: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      gallery = { ...gallery, ...patch }
      return gallery
    }),
    softDelete: vi.fn(async () => {
      gallery = { ...gallery, deletedAt: new Date() }
      return gallery
    }),
    restore: vi.fn(async () => {
      gallery = { ...gallery, deletedAt: null }
      return gallery
    }),
    slugExists: vi.fn(async () => false),
    isUrlReserved: vi.fn(async () => false),
    itemsFor: vi.fn(async () => items),
    findItemById: vi.fn(async (id: string): Promise<Record<string, unknown> | undefined> =>
      items.find((item) => item.id === id),
    ),
    maxPosition: vi.fn(async () => 0),
    createItem: vi.fn(async (values: Record<string, unknown>) => {
      const row = itemRow(values)
      items.push(row)
      return row
    }),
    deleteItem: vi.fn(async () => undefined),
  }
  const mediaService = {
    findById: vi.fn(async () => ({ id: MEDIA_ID, kind: 'image' })),
    setVisibility: vi.fn(async () => undefined),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createGalleriesService({
    repository: repository as never,
    mediaService: mediaService as unknown as MediaService,
    audit,
  })
  return { service, repository, mediaService, items }
}

describe('servicio de galerías', () => {
  it('crea galerías con portada válida y URL única', async () => {
    const { service, mediaService } = setup()
    const gallery = await service.create(
      { title: 'Galería', slug: 'galeria', coverMediaId: MEDIA_ID },
      actor,
    )
    expect(gallery.items).toHaveLength(1)
    expect(mediaService.setVisibility).toHaveBeenCalledWith(MEDIA_ID, 'public')
  })

  it('rechaza slugs, URLs y portadas inválidas', async () => {
    const { service, repository, mediaService } = setup()
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.create({ title: 'G', slug: 'galeria' }, actor)).rejects.toThrow('slug')
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.create({ title: 'G', slug: 'galeria' }, actor)).rejects.toThrow(
      'reservada',
    )
    mediaService.findById.mockResolvedValueOnce({ id: MEDIA_ID, kind: 'document' })
    await expect(
      service.create({ title: 'G', slug: 'galeria', coverMediaId: MEDIA_ID }, actor),
    ).rejects.toThrow('imagen')
  })

  it('actualiza, elimina y restaura galerías', async () => {
    const { service, repository } = setup()
    await expect(service.update(GALLERY_ID, { title: 'Nueva' }, actor)).resolves.toMatchObject({
      title: 'Nueva',
    })
    repository.findById.mockResolvedValueOnce(galleryRow({ deletedAt: new Date() }))
    await expect(service.update(GALLERY_ID, { title: 'X' }, actor)).rejects.toThrow('eliminada')
    await expect(service.delete(GALLERY_ID, actor)).resolves.toBeUndefined()
    await expect(service.restore(GALLERY_ID, actor)).resolves.toMatchObject({ id: GALLERY_ID })
    repository.findById.mockResolvedValueOnce(galleryRow({ deletedAt: new Date() }))
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.restore(GALLERY_ID, actor)).rejects.toThrow('reservada')
  })

  it('agrega elementos validando imagen y texto alternativo', async () => {
    const { service, mediaService } = setup()
    const item = await service.addItem(GALLERY_ID, { mediaId: MEDIA_ID, altText: 'Jornada' }, actor)
    expect(item.position).toBe(1)
    expect(mediaService.setVisibility).toHaveBeenCalledWith(MEDIA_ID, 'public')
    await expect(
      service.addItem(GALLERY_ID, { mediaId: MEDIA_ID, altText: ' ' }, actor),
    ).rejects.toThrow('alternativo')
    mediaService.findById.mockResolvedValueOnce({ id: MEDIA_ID, kind: 'document' })
    await expect(
      service.addItem(GALLERY_ID, { mediaId: MEDIA_ID, altText: 'Foto' }, actor),
    ).rejects.toThrow('imagen')
  })

  it('elimina elementos, lista y consulta galerías públicas', async () => {
    const { service, repository } = setup()
    await expect(service.removeItem(GALLERY_ID, ITEM_ID, actor)).resolves.toBeUndefined()
    repository.findItemById.mockResolvedValueOnce(undefined)
    await expect(service.removeItem(GALLERY_ID, ITEM_ID, actor)).rejects.toThrow('No se encontró')
    expect((await service.listPublic({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    await expect(service.getBySlug('galeria')).resolves.toMatchObject({ id: GALLERY_ID })
    repository.findBySlug.mockResolvedValueOnce(undefined)
    await expect(service.getBySlug('no-existe')).rejects.toThrow('No se encontró')
  })
})

describe('servicio de galerías — ramas adicionales', () => {
  it('crea sin portada y actualiza todos los campos', async () => {
    const { service, repository } = setup()
    await expect(
      service.create({ title: 'Sin portada', slug: 'sin-portada' }, actor),
    ).resolves.toMatchObject({ coverMediaId: null })
    await expect(
      service.update(
        GALLERY_ID,
        { title: 'Actualizada', description: null, coverMediaId: null },
        actor,
      ),
    ).resolves.toMatchObject({ title: 'Actualizada' })
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.update(GALLERY_ID, { slug: 'otro' }, actor)).rejects.toThrow('slug')
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.update(GALLERY_ID, { slug: 'otro' }, actor)).rejects.toThrow('reservada')
  })

  it('cubre restauración activa, detalle inexistente y elementos inválidos', async () => {
    const { service, repository } = setup()
    await expect(service.restore(GALLERY_ID, actor)).resolves.toMatchObject({ id: GALLERY_ID })
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.getById(GALLERY_ID)).rejects.toThrow('No se encontró')
    repository.findById.mockResolvedValueOnce(galleryRow({ deletedAt: new Date() }))
    await expect(
      service.addItem(GALLERY_ID, { mediaId: MEDIA_ID, altText: 'Foto' }, actor),
    ).rejects.toThrow('No se encontró')
    repository.findItemById.mockResolvedValueOnce(itemRow({ galleryId: CHILD_ID }))
    await expect(service.removeItem(GALLERY_ID, ITEM_ID, actor)).rejects.toThrow('No se encontró')
  })

  it('asigna posición explícita y lista administración', async () => {
    const { service } = setup()
    const item = await service.addItem(
      GALLERY_ID,
      { mediaId: MEDIA_ID, altText: 'Foto', position: 7 },
      actor,
    )
    expect(item.position).toBe(7)
    expect((await service.listAdmin({ page: 1, pageSize: 20 })).items).toHaveLength(1)
  })
})
