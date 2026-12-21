/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import { createPagesService } from './pages.service.js'

const PAGE_ID = '123e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '423e4567-e89b-42d3-a456-426614174000' }

function pageRow(overrides: Record<string, unknown> = {}) {
  return {
    id: PAGE_ID,
    title: 'Institucional',
    slug: 'institucional',
    section: 'institucional',
    excerpt: null,
    bodyHtml: '<p>Contenido</p>',
    bodyText: 'Contenido',
    metaTitle: null,
    metaDescription: null,
    publishedAt: new Date('2026-01-01T00:00:00.000Z'),
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function setup() {
  let row: Record<string, unknown> = pageRow()
  const repository = {
    list: vi.fn(async () => ({ rows: [row], total: 1 })),
    findById: vi.fn(async () => row),
    findBySlug: vi.fn(async () => row),
    create: vi.fn(async (values: Record<string, unknown>) => {
      row = pageRow(values)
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
    slugExists: vi.fn(async () => false),
    isUrlReserved: vi.fn(async () => false),
    createRedirect: vi.fn(async () => undefined),
    documentsFor: vi.fn(async () => [] as Array<Record<string, unknown>>),
  }
  const mediaService = { validatePublicDocuments: vi.fn(async () => undefined) }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const jobQueue = { enqueueContentRevalidation: vi.fn(async () => undefined) }
  const service = createPagesService({
    repository: repository as never,
    mediaService,
    audit,
    jobQueue,
  })
  return { service, repository, mediaService, audit, jobQueue }
}

const MEDIA_ID = '523e4567-e89b-42d3-a456-426614174000'
const documentRow = {
  pageId: PAGE_ID,
  mediaId: MEDIA_ID,
  title: 'Informe anual',
  position: 0,
  originalName: 'informe.pdf',
  mimeType: 'application/pdf',
  extension: 'pdf',
  sizeBytes: 2048,
}

const input = {
  title: 'Institucional',
  slug: 'institucional',
  section: 'institucional' as const,
  bodyHtml: '<p>Contenido</p>',
}

describe('servicio de páginas', () => {
  it('sanea el HTML y registra la URL canónica', async () => {
    const { service, repository, jobQueue } = setup()
    const page = await service.create(
      { ...input, bodyHtml: '<p>Hola</p><script>alert(1)</script>' },
      actor,
    )

    expect(page.url).toBe('/institucional/institucional')
    expect(page.bodyHtml).not.toContain('script')
    expect(repository.create).toHaveBeenCalled()
    expect(jobQueue.enqueueContentRevalidation).toHaveBeenCalledWith([
      '/institucional/institucional',
      '/',
    ])
  })

  it('sanea el HTML almacenado antes de renderizarlo', async () => {
    const { service, repository } = setup()
    repository.findById.mockResolvedValueOnce(
      pageRow({ bodyHtml: '<p>Hola</p><script>alert(1)</script>' }),
    )

    const page = await service.getById(PAGE_ID)
    expect(page.bodyHtml).toBe('<p>Hola</p>')
  })

  it('publica de inmediato y programa fechas futuras', async () => {
    const { service } = setup()
    const current = await service.getById(PAGE_ID)
    expect(current.status).toBe('published')

    const future = new Date(Date.now() + 86_400_000).toISOString()
    const scheduled = await service.create({ ...input, publishedAt: future }, actor)
    expect(scheduled.status).toBe('scheduled')
    expect((await service.preview(PAGE_ID)).status).toBe('scheduled')
  })

  it('excluye programadas y eliminadas de los listados públicos', async () => {
    const { service, repository } = setup()
    await service.listPublic({ page: 1, pageSize: 20 })
    expect(repository.list).toHaveBeenCalledWith(expect.objectContaining({ publishedOnly: true }))
  })

  it('actualiza el slug y crea la redirección después de liberar la URL', async () => {
    const { service, repository } = setup()
    const page = await service.update(PAGE_ID, { slug: 'nueva-ruta' }, actor)

    expect(page.slug).toBe('nueva-ruta')
    expect(repository.update).toHaveBeenCalled()
    expect(repository.createRedirect).toHaveBeenCalledWith(
      '/institucional/institucional',
      '/institucional/nueva-ruta',
    )
    expect(repository.update.mock.invocationCallOrder[0]).toBeLessThan(
      repository.createRedirect.mock.invocationCallOrder[0] ?? 0,
    )
  })

  it('rechaza URLs reservadas y restauración con URL reasignada', async () => {
    const { service, repository } = setup()
    repository.isUrlReserved.mockResolvedValue(true)
    await expect(service.create(input, actor)).rejects.toThrow('reservada')

    repository.isUrlReserved.mockResolvedValue(false)
    await expect(
      service.create({ ...input, slug: 'directorio', section: 'institucional' }, actor),
    ).rejects.toThrow('/institucional/directorio está reservada')
    await expect(
      service.create({ ...input, slug: 'normatividad', section: 'transparencia' }, actor),
    ).rejects.toThrow('/transparencia/normatividad está reservada')
    await expect(
      service.create({ ...input, slug: 'horarios', section: 'atencion-y-servicios' }, actor),
    ).resolves.toMatchObject({ url: '/atencion-y-servicios/horarios' })
    repository.findById.mockResolvedValueOnce(pageRow({ deletedAt: new Date() }))
    repository.slugExists.mockResolvedValue(true)
    await expect(service.restore(PAGE_ID, actor)).rejects.toThrow('reasignada')
  })

  it('elimina lógicamente y revalida la ruta', async () => {
    const { service, repository, jobQueue } = setup()
    await service.delete(PAGE_ID, actor)
    expect(repository.softDelete).toHaveBeenCalledWith(PAGE_ID)
    expect(jobQueue.enqueueContentRevalidation).toHaveBeenCalledWith([
      '/institucional/institucional',
      '/',
    ])
  })

  it('cubre administración, errores y actualización completa', async () => {
    const { service, repository, jobQueue } = setup()
    const admin = await service.listAdmin({ page: 1, pageSize: 20, includeDeleted: true })
    expect(admin.items).toHaveLength(1)

    repository.findById.mockResolvedValueOnce(undefined as never)
    await expect(service.getById('00000000-0000-4000-8000-000000000000')).rejects.toThrow(
      'No se encontró',
    )
    repository.findById.mockResolvedValueOnce(pageRow({ deletedAt: new Date() }))
    await expect(service.preview(PAGE_ID)).rejects.toThrow('No se encontró')

    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('slug')
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('reservada')

    const updated = await service.update(
      PAGE_ID,
      {
        title: 'Nuevo título',
        section: 'atencion-y-servicios',
        excerpt: 'Resumen',
        bodyHtml: '<h2>Nuevo</h2><p>Texto</p>',
        metaTitle: 'Meta',
        metaDescription: 'Descripción',
        publishedAt: new Date(Date.now() + 86_400_000).toISOString(),
      },
      actor,
    )
    expect(updated.url).toBe('/atencion-y-servicios/institucional')
    expect(updated.status).toBe('scheduled')
    expect(repository.createRedirect).toHaveBeenCalledWith(
      '/institucional/institucional',
      '/atencion-y-servicios/institucional',
    )

    repository.findById.mockResolvedValueOnce(pageRow({ deletedAt: new Date() }))
    await expect(service.update(PAGE_ID, { title: 'X' }, actor)).rejects.toThrow('eliminada')

    repository.findById.mockResolvedValueOnce(pageRow())
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.update(PAGE_ID, { slug: 'otro-slug' }, actor)).rejects.toThrow('slug')

    repository.findById.mockResolvedValueOnce(pageRow())
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.update(PAGE_ID, { slug: 'otro-slug' }, actor)).rejects.toThrow('reservada')

    repository.findById.mockResolvedValueOnce(pageRow())
    await expect(service.restore(PAGE_ID, actor)).resolves.toMatchObject({ id: PAGE_ID })

    jobQueue.enqueueContentRevalidation.mockRejectedValueOnce(new Error('cola caída'))
    await expect(service.create(input, actor)).resolves.toMatchObject({ id: PAGE_ID })
  })

  it('persiste y devuelve documentos adjuntos en orden', async () => {
    const { service, repository, mediaService } = setup()
    const documents = [{ mediaId: MEDIA_ID, title: 'Informe anual' }]
    repository.documentsFor.mockResolvedValue([documentRow])

    const created = await service.create({ ...input, documents }, actor)
    expect(created.documents).toEqual([
      {
        mediaId: MEDIA_ID,
        title: 'Informe anual',
        originalName: 'informe.pdf',
        mimeType: 'application/pdf',
        extension: 'pdf',
        sizeBytes: 2048,
      },
    ])
    expect(repository.create).toHaveBeenCalledWith(expect.any(Object), documents)
    expect(mediaService.validatePublicDocuments).toHaveBeenCalledWith([MEDIA_ID])

    await service.update(PAGE_ID, { documents: [] }, actor)
    expect(repository.update).toHaveBeenLastCalledWith(PAGE_ID, expect.any(Object), [])
    expect(mediaService.validatePublicDocuments).toHaveBeenCalledTimes(2)
  })

  it('conserva los adjuntos cuando la actualización omite el campo', async () => {
    const { service, repository, mediaService } = setup()
    await service.update(PAGE_ID, { title: 'Sin cambios de adjuntos' }, actor)
    expect(repository.update).toHaveBeenLastCalledWith(PAGE_ID, expect.any(Object), undefined)
    expect(mediaService.validatePublicDocuments).not.toHaveBeenCalled()
  })

  it('filtra adjuntos no públicos en la respuesta pública', async () => {
    const { service, repository } = setup()
    await service.getBySlug('institucional')
    expect(repository.documentsFor).toHaveBeenCalledWith([PAGE_ID], true)

    await service.getById(PAGE_ID)
    expect(repository.documentsFor).toHaveBeenLastCalledWith([PAGE_ID], false)
  })

  it('convierte HTML vacío o solo scripts en error de validación', async () => {
    const { service } = setup()
    await expect(
      service.create({ ...input, bodyHtml: '<script>x</script>' }, actor),
    ).rejects.toThrow('vacío')
  })

  describe('servicio de páginas — eliminación definitiva', () => {
    it('exige retirar antes de purgar y elimina definitivamente', async () => {
      const { service, repository, audit } = setup()
      await expect(service.permanentDelete(PAGE_ID, actor)).rejects.toThrow('retira')

      repository.findById.mockResolvedValueOnce(pageRow({ deletedAt: new Date() }))
      await expect(service.permanentDelete(PAGE_ID, actor)).resolves.toBeUndefined()
      expect(repository.hardDelete).toHaveBeenCalledWith(PAGE_ID, '/institucional/institucional')
      expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'page.purged' }))
    })
  })
})
