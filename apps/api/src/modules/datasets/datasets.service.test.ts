/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { MediaService } from '../media/media.service.js'
import { createDatasetsService } from './datasets.service.js'

const ID = '123e4567-e89b-42d3-a456-426614174000'
const RESOURCE_ID = '223e4567-e89b-42d3-a456-426614174000'
const MEDIA_ID = '323e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '423e4567-e89b-42d3-a456-426614174000' }

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: ID,
    name: 'Dataset',
    slug: 'dataset',
    description: 'Datos',
    formats: ['CSV'],
    license: 'CC-BY-4.0',
    datosGovUrl: 'https://www.datos.gov.co/',
    publicationDate: '2026-01-31',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function rawResource(overrides: Record<string, unknown> = {}) {
  return {
    id: RESOURCE_ID,
    datasetId: ID,
    name: 'Recurso',
    format: 'CSV',
    mediaId: null,
    url: 'https://example.test/data.csv',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function joinedResource(overrides: Record<string, unknown> = {}) {
  return {
    ...rawResource(),
    mediaOriginalName: null,
    mediaMimeType: null,
    mediaSizeBytes: null,
    ...overrides,
  }
}

function setup() {
  let current: Record<string, unknown> | undefined = row()
  let resources: Record<string, unknown>[] = [joinedResource()]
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
        current = { ...row(), ...patch }
        return current
      },
    ),
    softDelete: vi.fn(async () => undefined),
    restore: vi.fn(async () => {
      current = { ...row(), deletedAt: null }
      return current
    }),
    createRedirect: vi.fn(async () => undefined),
    resourcesFor: vi.fn(async () => resources),
    findResourceById: vi.fn(async (): Promise<Record<string, unknown> | undefined> =>
      rawResource(resources[0]),
    ),
    createResource: vi.fn(
      async (values: Record<string, unknown>): Promise<Record<string, unknown> | undefined> =>
        rawResource(values),
    ),
    updateResource: vi.fn(async (_id: string, patch: Record<string, unknown>) =>
      rawResource({ ...resources[0], ...patch }),
    ),
    softDeleteResource: vi.fn(async () => undefined),
    resourceWithMedia: vi.fn(async () => resources[0]),
  }
  const mediaService = {
    findById: vi.fn(async () => ({ id: MEDIA_ID, kind: 'document' })),
    setVisibility: vi.fn(async () => undefined),
  }
  const service = createDatasetsService({
    repository: repository as never,
    mediaService: mediaService as unknown as MediaService,
    audit: { record: vi.fn(async () => undefined) },
  })
  return {
    service,
    repository,
    mediaService,
    setCurrent: (value: Record<string, unknown> | undefined) => (current = value),
    setResources: (value: Record<string, unknown>[]) => (resources = value),
  }
}

const input = {
  name: 'Dataset',
  slug: 'dataset',
  description: 'Datos',
  formats: ['CSV'],
  license: 'CC-BY-4.0',
  datosGovUrl: 'https://www.datos.gov.co/',
  publicationDate: '2026-01-31',
}

describe('servicio de datasets', () => {
  it('crea, actualiza, lista y consulta datasets con recursos', async () => {
    const { service, repository } = setup()
    await expect(service.create(input, actor)).resolves.toMatchObject({
      url: '/datos-abiertos/dataset',
      resources: [{ id: RESOURCE_ID }],
    })
    expect((await service.listAdmin({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    expect((await service.listPublic({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    await expect(service.getById(ID)).resolves.toMatchObject({ id: ID })
    await expect(service.getBySlug('dataset')).resolves.toMatchObject({ id: ID })
    await expect(service.update(ID, { slug: 'dataset-2' }, actor)).resolves.toMatchObject({
      slug: 'dataset-2',
    })
    expect(repository.createRedirect).toHaveBeenCalledWith(
      '/datos-abiertos/dataset',
      '/datos-abiertos/dataset-2',
    )
  })

  it('valida slug, URL, actualizaciones y borrado lógico', async () => {
    const { service, repository, setCurrent } = setup()
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('slug')
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('reservada')
    repository.create.mockResolvedValueOnce(undefined)
    await expect(service.create(input, actor)).rejects.toThrow('No se pudo')
    await expect(service.update(ID, { slug: 'dataset-2' }, actor)).resolves.toBeDefined()
    setCurrent(row({ deletedAt: new Date() }))
    await expect(service.update(ID, { name: 'X' }, actor)).rejects.toThrow('eliminado')
    setCurrent(undefined)
    await expect(service.update(ID, { name: 'X' }, actor)).rejects.toThrow('No se encontró')
    setCurrent(row())
    repository.update.mockResolvedValueOnce(undefined)
    await expect(service.update(ID, { name: 'X' }, actor)).rejects.toThrow('No se encontró')
    await expect(service.delete(ID, actor)).resolves.toBeUndefined()
    setCurrent(row({ deletedAt: new Date() }))
    await expect(service.restore(ID, actor)).resolves.toMatchObject({ id: ID })
    setCurrent(row({ deletedAt: new Date() }))
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.restore(ID, actor)).rejects.toThrow('reasignada')
    setCurrent(row({ deletedAt: new Date() }))
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.restore(ID, actor)).rejects.toThrow('reasignada')
    setCurrent(undefined)
    await expect(service.restore(ID, actor)).rejects.toThrow('No se encontró')
    await expect(service.delete(ID, actor)).rejects.toThrow('No se encontró')
  })

  it('gestiona recursos con archivo o enlace', async () => {
    const { service, mediaService } = setup()
    await expect(
      service.addResource(ID, { name: 'Recurso', format: 'PDF', mediaId: MEDIA_ID }, actor),
    ).resolves.toMatchObject({ id: RESOURCE_ID })
    expect(mediaService.setVisibility).toHaveBeenCalledWith(MEDIA_ID, 'public')
    await expect(
      service.addResource(ID, { name: 'Recurso 2', format: 'CSV', url: 'https://x.test' }, actor),
    ).resolves.toBeDefined()
    await expect(
      service.updateResource(ID, RESOURCE_ID, { mediaId: MEDIA_ID }, actor),
    ).resolves.toBeDefined()
    await expect(
      service.updateResource(ID, RESOURCE_ID, { url: null, mediaId: null }, actor),
    ).rejects.toThrow('archivo o enlace')
    await expect(service.removeResource(ID, RESOURCE_ID, actor)).resolves.toBeUndefined()
  })

  it('rechaza recursos inválidos o inexistentes', async () => {
    const { service, repository, mediaService, setCurrent, setResources } = setup()
    setCurrent(undefined)
    await expect(
      service.addResource(ID, { name: 'R', format: 'CSV', url: 'https://x.test' }, actor),
    ).rejects.toThrow('No se encontró')
    setCurrent(row())
    await expect(
      service.addResource(ID, { name: 'R', format: 'CSV', mediaId: null, url: null }, actor),
    ).rejects.toThrow('archivo o enlace')
    mediaService.findById.mockResolvedValueOnce({ id: MEDIA_ID, kind: 'image' })
    await expect(
      service.addResource(ID, { name: 'R', format: 'PNG', mediaId: MEDIA_ID }, actor),
    ).rejects.toThrow('documento')
    repository.createResource.mockResolvedValueOnce(undefined)
    await expect(
      service.addResource(ID, { name: 'R', format: 'CSV', url: 'https://x.test' }, actor),
    ).rejects.toThrow('No se pudo')
    repository.findResourceById.mockResolvedValueOnce(undefined)
    await expect(service.updateResource(ID, RESOURCE_ID, { name: 'R' }, actor)).rejects.toThrow(
      'No se encontró',
    )
    repository.findResourceById.mockResolvedValueOnce(rawResource({ datasetId: 'other' }))
    await expect(service.updateResource(ID, RESOURCE_ID, { name: 'R' }, actor)).rejects.toThrow(
      'No se encontró',
    )
    repository.findResourceById.mockResolvedValueOnce(rawResource())
    repository.resourceWithMedia.mockResolvedValueOnce(undefined)
    await expect(service.updateResource(ID, RESOURCE_ID, { name: 'R' }, actor)).rejects.toThrow(
      'No se encontró',
    )
    setResources([])
    repository.findResourceById.mockResolvedValueOnce(undefined)
    await expect(service.removeResource(ID, RESOURCE_ID, actor)).rejects.toThrow('No se encontró')
  })

  it('consulta datasets inexistentes', async () => {
    const { service, repository, setCurrent } = setup()
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.getById(ID)).rejects.toThrow('No se encontró')
    repository.findBySlug.mockResolvedValueOnce(undefined)
    await expect(service.getBySlug('x')).rejects.toThrow('No se encontró')
    setCurrent(undefined)
    await expect(service.removeResource(ID, RESOURCE_ID, actor)).rejects.toThrow('No se encontró')
  })
})
