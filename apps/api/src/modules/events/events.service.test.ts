/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import { createEventsService } from './events.service.js'

const EVENT_ID = '123e4567-e89b-42d3-a456-426614174000'
const MEDIA_ID = '423e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '523e4567-e89b-42d3-a456-426614174000' }

function eventRow(overrides: Record<string, unknown> = {}) {
  return {
    id: EVENT_ID,
    title: 'Jornada',
    slug: 'jornada',
    descriptionHtml: '<p>Descripción</p>',
    descriptionText: 'Descripción',
    startAt: new Date('2099-01-01T12:00:00.000Z'),
    endAt: new Date('2099-01-01T14:00:00.000Z'),
    allDay: false,
    location: null,
    virtualUrl: null,
    coverMediaId: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function setup() {
  let row: Record<string, unknown> = eventRow()
  const repository = {
    list: vi.fn(async () => ({ rows: [row], total: 1 })),
    findById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => row),
    findBySlug: vi.fn(async (): Promise<Record<string, unknown> | undefined> => row),
    create: vi.fn(async (values: Record<string, unknown>) => {
      row = eventRow({ descriptionHtml: null, descriptionText: null, endAt: null, ...values })
      return row
    }),
    update: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      row = { ...row, ...patch }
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
    slugExists: vi.fn(async () => false),
    isUrlReserved: vi.fn(async () => false),
  }
  const mediaService = {
    findById: vi.fn(async () => ({ id: MEDIA_ID, kind: 'image' })),
    setVisibility: vi.fn(async () => undefined),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createEventsService({
    repository: repository as never,
    mediaService: mediaService as unknown as MediaService,
    audit,
  })
  return { service, repository, mediaService, audit }
}

const input = {
  title: 'Jornada',
  slug: 'jornada',
  descriptionHtml: '<p>Descripción</p><script>alert(1)</script>',
  startAt: '2099-01-01T12:00:00.000Z',
  endAt: '2099-01-01T14:00:00.000Z',
  allDay: false,
}

describe('servicio de eventos', () => {
  it('crea eventos, sanea la descripción y publica la portada', async () => {
    const { service, mediaService } = setup()
    const event = await service.create({ ...input, coverMediaId: MEDIA_ID }, actor)
    expect(event.descriptionHtml).not.toContain('script')
    expect(event.status).toBe('upcoming')
    expect(mediaService.setVisibility).toHaveBeenCalledWith(MEDIA_ID, 'public')
  })

  it('rechaza fechas inválidas, slugs duplicados y portadas que no son imágenes', async () => {
    const { service, repository, mediaService } = setup()
    await expect(
      service.create({ ...input, endAt: '2099-01-01T10:00:00.000Z' }, actor),
    ).rejects.toThrow('anterior')
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('slug')
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('reservada')
    mediaService.findById.mockResolvedValueOnce({ id: MEDIA_ID, kind: 'document' })
    await expect(service.create({ ...input, coverMediaId: MEDIA_ID }, actor)).rejects.toThrow(
      'imagen',
    )
    await expect(
      service.create({ ...input, descriptionHtml: '<script>x</script>' }, actor),
    ).rejects.toThrow('vacía')
  })

  it('actualiza, lista y consulta eventos públicos', async () => {
    const { service, repository } = setup()
    await expect(service.update(EVENT_ID, { title: 'Nuevo' }, actor)).resolves.toMatchObject({
      title: 'Nuevo',
    })
    repository.findById.mockResolvedValueOnce(eventRow({ deletedAt: new Date() }))
    await expect(service.update(EVENT_ID, { title: 'X' }, actor)).rejects.toThrow('eliminado')
    expect((await service.listPublic({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    await expect(service.getBySlug('jornada')).resolves.toMatchObject({ id: EVENT_ID })

    repository.findById.mockResolvedValueOnce(
      eventRow({
        startAt: new Date('2020-01-01T00:00:00.000Z'),
        endAt: new Date('2020-01-01T01:00:00.000Z'),
      }),
    )
    await expect(service.getById(EVENT_ID)).resolves.toMatchObject({ status: 'past' })
    repository.findById.mockResolvedValueOnce(
      eventRow({
        startAt: new Date('2020-01-01T00:00:00.000Z'),
        endAt: new Date('2099-01-01T00:00:00.000Z'),
      }),
    )
    await expect(service.getById(EVENT_ID)).resolves.toMatchObject({ status: 'ongoing' })
  })

  it('elimina y restaura eventos con validación de URL', async () => {
    const { service, repository } = setup()
    await expect(service.delete(EVENT_ID, actor)).resolves.toBeUndefined()
    await expect(service.restore(EVENT_ID, actor)).resolves.toMatchObject({ id: EVENT_ID })
    repository.findById.mockResolvedValueOnce(eventRow({ deletedAt: new Date() }))
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.restore(EVENT_ID, actor)).rejects.toThrow('reservada')
    repository.findBySlug.mockResolvedValueOnce(undefined)
    await expect(service.getBySlug('no-existe')).rejects.toThrow('No se encontró')
  })
})

describe('servicio de eventos — ramas adicionales', () => {
  it('crea eventos sin descripción ni fin y lista administración', async () => {
    const { service } = setup()
    const event = await service.create(
      {
        title: 'Todo el día',
        slug: 'todo-el-dia',
        startAt: '2099-01-01T00:00:00.000Z',
        allDay: true,
      },
      actor,
    )
    expect(event.descriptionHtml).toBeNull()
    expect(event.endAt).toBeNull()
    expect((await service.listAdmin({ page: 1, pageSize: 20 })).items).toHaveLength(1)
  })

  it('valida conflictos de slug, URL y fechas al actualizar', async () => {
    const { service, repository } = setup()
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.update(EVENT_ID, { slug: 'otro' }, actor)).rejects.toThrow('slug')
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.update(EVENT_ID, { slug: 'otro' }, actor)).rejects.toThrow('reservada')
    await expect(
      service.update(EVENT_ID, { startAt: '2100-01-01T00:00:00.000Z' }, actor),
    ).rejects.toThrow('anterior')
    await expect(
      service.update(EVENT_ID, { descriptionHtml: null, coverMediaId: null, endAt: null }, actor),
    ).resolves.toMatchObject({ descriptionHtml: null, endAt: null })
  })

  it('cubre detalle inexistente y restauración de un evento activo', async () => {
    const { service, repository } = setup()
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.getById(EVENT_ID)).rejects.toThrow('No se encontró')
    await expect(service.restore(EVENT_ID, actor)).resolves.toMatchObject({ id: EVENT_ID })
  })
})
