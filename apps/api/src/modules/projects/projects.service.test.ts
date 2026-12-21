/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { MediaService } from '../media/media.service.js'
import { createProjectsService } from './projects.service.js'

const ID = '123e4567-e89b-42d3-a456-426614174000'
const MEDIA_ID = '223e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '323e4567-e89b-42d3-a456-426614174000' }

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: ID,
    name: 'Proyecto',
    slug: 'proyecto',
    descriptionHtml: '<p>Descripción</p>',
    descriptionText: 'Descripción',
    status: 'en_ejecucion',
    year: 2026,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    budget: '1000.00',
    mediaId: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function setup() {
  let current: Record<string, unknown> | undefined = row()
  const repository = {
    list: vi.fn(async () => ({ rows: [current], total: 1 })),
    findById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => current),
    findBySlug: vi.fn(async (): Promise<Record<string, unknown> | undefined> => current),
    slugExists: vi.fn(async () => false),
    isUrlReserved: vi.fn(async () => false),
    create: vi.fn(
      async (values: Record<string, unknown>): Promise<Record<string, unknown> | undefined> => {
        current = row(values)
        return current
      },
    ),
    update: vi.fn(
      async (
        _id: string,
        patch: Record<string, unknown>,
      ): Promise<Record<string, unknown> | undefined> => {
        current = { ...current, ...patch }
        return current
      },
    ),
    softDelete: vi.fn(async () => undefined),
    restore: vi.fn(async () => {
      current = { ...current, deletedAt: null }
      return current
    }),
    createRedirect: vi.fn(async () => undefined),
  }
  const mediaService = {
    findById: vi.fn(async () => ({ id: MEDIA_ID, kind: 'document' })),
    setVisibility: vi.fn(async () => undefined),
  }
  const service = createProjectsService({
    repository: repository as never,
    mediaService: mediaService as unknown as MediaService,
    audit: { record: vi.fn(async () => undefined) },
  })
  return {
    service,
    repository,
    mediaService,
    setCurrent: (value: Record<string, unknown> | undefined) => (current = value),
  }
}

const input = {
  name: 'Proyecto',
  descriptionHtml: '<p>Descripción</p>',
  status: 'en_ejecucion' as const,
  year: 2026,
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  budget: '1000.00',
  slug: 'proyecto',
}

describe('servicio de proyectos', () => {
  it('crea, lista y consulta proyectos', async () => {
    const { service, mediaService } = setup()
    await expect(service.create({ ...input, mediaId: MEDIA_ID }, actor)).resolves.toMatchObject({
      url: '/planes-y-proyectos/proyectos/proyecto',
      descriptionText: 'Descripción',
    })
    expect(mediaService.setVisibility).toHaveBeenCalledWith(MEDIA_ID, 'public')
    expect((await service.listAdmin({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    expect((await service.listPublic({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    await expect(service.getById(ID)).resolves.toMatchObject({ id: ID })
    await expect(service.getBySlug('proyecto')).resolves.toMatchObject({ id: ID })
    await service.create({ ...input, slug: 'proyecto-2', descriptionHtml: undefined }, actor)
  })

  it('rechaza fechas, descripción vacía, slug, URL y medio', async () => {
    const { service, repository, mediaService } = setup()
    await expect(
      service.create({ ...input, startDate: '2026-12-31', endDate: '2026-01-01' }, actor),
    ).rejects.toThrow('anterior')
    await expect(service.create({ ...input, descriptionHtml: '<p></p>' }, actor)).rejects.toThrow(
      'vacía',
    )
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('slug')
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('reservada')
    mediaService.findById.mockResolvedValueOnce({ id: MEDIA_ID, kind: 'image' })
    await expect(service.create({ ...input, mediaId: MEDIA_ID }, actor)).rejects.toThrow(
      'documento',
    )
    mediaService.findById.mockResolvedValueOnce(undefined as never)
    await expect(service.create({ ...input, mediaId: MEDIA_ID }, actor)).rejects.toThrow(
      'documento',
    )
    repository.create.mockResolvedValueOnce(undefined)
    await expect(service.create(input, actor)).rejects.toThrow('No se pudo')
  })

  it('actualiza con redirección y protege eliminados', async () => {
    const { service, repository, setCurrent } = setup()
    await expect(
      service.update(ID, { slug: 'proyecto-2', descriptionHtml: null }, actor),
    ).resolves.toMatchObject({ slug: 'proyecto-2', descriptionHtml: null })
    expect(repository.createRedirect).toHaveBeenCalledWith(
      '/planes-y-proyectos/proyectos/proyecto',
      '/planes-y-proyectos/proyectos/proyecto-2',
    )
    await expect(service.update(ID, { descriptionHtml: '<p></p>' }, actor)).rejects.toThrow('vacía')
    setCurrent(row({ deletedAt: new Date() }))
    await expect(service.update(ID, { name: 'X' }, actor)).rejects.toThrow('eliminado')
    setCurrent(undefined)
    await expect(service.update(ID, { name: 'X' }, actor)).rejects.toThrow('No se encontró')
    setCurrent(row())
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.update(ID, { slug: 'proyecto-3' }, actor)).rejects.toThrow('slug')
    repository.update.mockResolvedValueOnce(undefined)
    await expect(service.update(ID, { name: 'X' }, actor)).rejects.toThrow('No se encontró')
  })

  it('elimina y restaura con reserva de URL', async () => {
    const { service, repository, setCurrent } = setup()
    await expect(service.delete(ID, actor)).resolves.toBeUndefined()
    setCurrent(row({ deletedAt: new Date() }))
    await expect(service.restore(ID, actor)).resolves.toMatchObject({ id: ID })
    setCurrent(row({ deletedAt: new Date() }))
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.restore(ID, actor)).rejects.toThrow('reasignada')
    setCurrent(row({ deletedAt: new Date() }))
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.restore(ID, actor)).rejects.toThrow('reasignada')
    setCurrent(row({ deletedAt: null }))
    await expect(service.restore(ID, actor)).resolves.toMatchObject({ id: ID })
    setCurrent(undefined)
    await expect(service.restore(ID, actor)).rejects.toThrow('No se encontró')
  })

  it('consulta proyectos inexistentes', async () => {
    const { service, repository } = setup()
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.getById(ID)).rejects.toThrow('No se encontró')
    repository.findBySlug.mockResolvedValueOnce(undefined)
    await expect(service.getBySlug('x')).rejects.toThrow('No se encontró')
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.delete(ID, actor)).rejects.toThrow('No se encontró')
  })
})
