/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import { createNewsService } from './news.service.js'

const NEWS_ID = '123e4567-e89b-42d3-a456-426614174000'
const CATEGORY_ID = '223e4567-e89b-42d3-a456-426614174000'
const TAG_ID = '323e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '423e4567-e89b-42d3-a456-426614174000' }

function categoryRow(overrides: Record<string, unknown> = {}) {
  return {
    id: CATEGORY_ID,
    name: 'Noticias',
    slug: 'noticias',
    description: null,
    newsCount: 1,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

function tagRow(overrides: Record<string, unknown> = {}) {
  return {
    id: TAG_ID,
    name: 'Actualidad',
    slug: 'actualidad',
    newsCount: 1,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

function articleRow(overrides: Record<string, unknown> = {}) {
  return {
    id: NEWS_ID,
    title: 'Noticias & más',
    slug: 'noticias-y-mas',
    excerpt: 'Resumen',
    bodyHtml: '<p>Contenido</p>',
    bodyText: 'Contenido',
    coverMediaId: null,
    author: null,
    source: null,
    isFeatured: false,
    publishedAt: new Date('2026-01-01T00:00:00.000Z'),
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function setup() {
  let row: Record<string, unknown> = articleRow()
  let category = categoryRow()
  let tag = tagRow()
  const categoryLinks = [{ newsId: NEWS_ID, ...categoryRow() }]
  const tagLinks = [{ newsId: NEWS_ID, ...tagRow() }]
  const repository = {
    list: vi.fn(async () => ({ rows: [row], total: 1 })),
    findById: vi.fn(async () => row),
    findBySlug: vi.fn(async () => row),
    create: vi.fn(async (values: Record<string, unknown>) => {
      row = articleRow(values)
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
    slugExists: vi.fn(async () => false),
    isUrlReserved: vi.fn(async () => false),
    createRedirect: vi.fn(async () => undefined),
    categoriesFor: vi.fn(async () => categoryLinks),
    tagsFor: vi.fn(async () => tagLinks),
    imagesFor: vi.fn(async () => [] as Array<Record<string, unknown>>),
    documentsFor: vi.fn(async () => [] as Array<Record<string, unknown>>),
    findCategoriesByIds: vi.fn(async (ids: string[]) =>
      ids.includes(CATEGORY_ID) ? [category] : [],
    ),
    findTagsByIds: vi.fn(async (ids: string[]) => (ids.includes(TAG_ID) ? [tag] : [])),
    replaceCategories: vi.fn(async () => undefined),
    replaceTags: vi.fn(async () => undefined),
    listCategories: vi.fn(async () => ({ rows: [category], total: 1 })),
    listTags: vi.fn(async () => ({ rows: [tag], total: 1 })),
    findCategoryById: vi.fn(async () => category),
    findTagById: vi.fn(async () => tag),
    categorySlugExists: vi.fn(async () => false),
    tagSlugExists: vi.fn(async () => false),
    createCategory: vi.fn(async (values: Record<string, unknown>) => {
      category = categoryRow(values)
      return category
    }),
    createTag: vi.fn(async (values: Record<string, unknown>) => {
      tag = tagRow(values)
      return tag
    }),
    updateCategory: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      category = { ...category, ...patch }
      return category
    }),
    updateTag: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      tag = { ...tag, ...patch }
      return tag
    }),
    softDeleteCategory: vi.fn(async () => category),
    softDeleteTag: vi.fn(async () => tag),
    countNewsByCategory: vi.fn(async () => 0),
    countNewsByTag: vi.fn(async () => 0),
  }
  const mediaService = {
    findById: vi.fn(async () => ({
      id: '423e4567-e89b-42d3-a456-426614174000',
      kind: 'image',
    })),
    setVisibility: vi.fn(async () => undefined),
    validatePublicDocuments: vi.fn(async () => undefined),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const jobQueue = { enqueueContentRevalidation: vi.fn(async () => undefined) }
  const service = createNewsService({
    repository: repository as never,
    mediaService: mediaService as unknown as MediaService,
    audit,
    jobQueue,
    siteUrl: 'https://cpgmae.test',
  })
  return { service, repository, mediaService, audit, jobQueue }
}

const MEDIA_ID = '523e4567-e89b-42d3-a456-426614174000'
const documentRow = {
  newsId: NEWS_ID,
  mediaId: MEDIA_ID,
  title: 'Comunicado',
  position: 0,
  originalName: 'comunicado.pdf',
  mimeType: 'application/pdf',
  extension: 'pdf',
  sizeBytes: 4096,
}

const input = {
  title: 'Noticias & más',
  slug: 'noticias-y-mas',
  bodyHtml: '<p>Contenido</p><script>alert(1)</script>',
  categoryIds: [CATEGORY_ID],
  tagIds: [TAG_ID],
}

describe('servicio de noticias', () => {
  it('crea la noticia con categorías, etiquetas y revalidación', async () => {
    const { service, repository, jobQueue } = setup()
    const news = await service.create(input, actor)

    expect(news.categories).toHaveLength(1)
    expect(news.tags).toHaveLength(1)
    expect(news.bodyHtml).not.toContain('script')
    expect(repository.replaceCategories).toHaveBeenCalledWith(NEWS_ID, [CATEGORY_ID])
    expect(jobQueue.enqueueContentRevalidation).toHaveBeenCalledWith([
      '/noticias/noticias-y-mas',
      '/noticias',
      '/',
    ])
  })

  it('persiste y devuelve documentos adjuntos en orden', async () => {
    const { service, repository, mediaService } = setup()
    const documents = [{ mediaId: MEDIA_ID, title: 'Comunicado' }]
    repository.documentsFor.mockResolvedValue([documentRow])

    const created = await service.create({ ...input, documents }, actor)
    expect(created.documents).toEqual([
      {
        mediaId: MEDIA_ID,
        title: 'Comunicado',
        originalName: 'comunicado.pdf',
        mimeType: 'application/pdf',
        extension: 'pdf',
        sizeBytes: 4096,
      },
    ])
    expect(repository.create).toHaveBeenCalledWith(expect.any(Object), documents, [])
    expect(mediaService.validatePublicDocuments).toHaveBeenCalledWith([MEDIA_ID])

    await service.update(NEWS_ID, { documents: [] }, actor)
    expect(repository.update).toHaveBeenLastCalledWith(
      NEWS_ID,
      expect.any(Object),
      [],
      undefined,
    )
    expect(mediaService.validatePublicDocuments).toHaveBeenCalledTimes(2)
  })

  it('conserva adjuntos al omitir el campo y filtra en la vista pública', async () => {
    const { service, repository, mediaService } = setup()
    await service.update(NEWS_ID, { title: 'Sin cambios de adjuntos' }, actor)
    expect(repository.update).toHaveBeenLastCalledWith(
      NEWS_ID,
      expect.any(Object),
      undefined,
      undefined,
    )
    expect(mediaService.validatePublicDocuments).not.toHaveBeenCalled()

    await service.getBySlug('noticias-y-mas')
    expect(repository.imagesFor).toHaveBeenLastCalledWith([NEWS_ID], true)
    expect(repository.documentsFor).toHaveBeenLastCalledWith([NEWS_ID], true)
    await service.getById(NEWS_ID)
    expect(repository.imagesFor).toHaveBeenLastCalledWith([NEWS_ID], false)
    expect(repository.documentsFor).toHaveBeenLastCalledWith([NEWS_ID], false)
  })

  it('persiste y devuelve imágenes de la noticia en orden', async () => {
    const { service, repository, mediaService } = setup()
    const imageRow = {
      id: '623e4567-e89b-42d3-a456-426614174000',
      newsId: NEWS_ID,
      mediaId: MEDIA_ID,
      originalName: 'foto.jpg',
      altText: 'Foto de la jornada',
      caption: 'Pie de foto',
      position: 0,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    }
    repository.imagesFor.mockResolvedValue([imageRow])

    const created = await service.create({ ...input, images: [{ mediaId: MEDIA_ID }] }, actor)
    expect(created.images).toEqual([
      {
        id: imageRow.id,
        newsId: NEWS_ID,
        mediaId: MEDIA_ID,
        originalName: 'foto.jpg',
        altText: 'Foto de la jornada',
        caption: 'Pie de foto',
        position: 0,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ])
    expect(repository.create).toHaveBeenCalledWith(expect.any(Object), [], [
      { mediaId: MEDIA_ID },
    ])
    expect(mediaService.setVisibility).toHaveBeenCalledWith(MEDIA_ID, 'public')

    await service.update(NEWS_ID, { images: [] }, actor)
    expect(repository.update).toHaveBeenLastCalledWith(
      NEWS_ID,
      expect.any(Object),
      undefined,
      [],
    )
    await service.update(NEWS_ID, { title: 'Sin cambios de imágenes' }, actor)
    expect(repository.update).toHaveBeenLastCalledWith(
      NEWS_ID,
      expect.any(Object),
      undefined,
      undefined,
    )
  })

  it('rechaza imágenes duplicadas o que no son imágenes', async () => {
    const { service, mediaService } = setup()
    await expect(
      service.create(
        { ...input, images: [{ mediaId: MEDIA_ID }, { mediaId: MEDIA_ID }] },
        actor,
      ),
    ).rejects.toThrow('dos veces')

    mediaService.findById.mockResolvedValueOnce({ id: MEDIA_ID, kind: 'document' })
    await expect(
      service.create({ ...input, images: [{ mediaId: MEDIA_ID }] }, actor),
    ).rejects.toThrow('imágenes')
  })

  it('rechaza noticias sin categoría y categorías inexistentes', async () => {
    const { service, repository } = setup()
    await expect(service.create({ ...input, categoryIds: [] }, actor)).rejects.toThrow(
      'al menos una categoría',
    )

    repository.findCategoriesByIds.mockResolvedValueOnce([])
    await expect(service.create({ ...input, categoryIds: [CATEGORY_ID] }, actor)).rejects.toThrow(
      'categorías',
    )
  })

  it('actualiza el slug y crea la redirección después de liberar la URL', async () => {
    const { service, repository } = setup()
    const news = await service.update(NEWS_ID, { slug: 'noticias-2026' }, actor)

    expect(news.slug).toBe('noticias-2026')
    expect(repository.createRedirect).toHaveBeenCalledWith(
      '/noticias/noticias-y-mas',
      '/noticias/noticias-2026',
    )
    expect(repository.update.mock.invocationCallOrder[0]).toBeLessThan(
      repository.createRedirect.mock.invocationCallOrder[0] ?? 0,
    )
  })

  it('normaliza categorías y etiquetas a kebab-case', async () => {
    const { service } = setup()
    const category = await service.createCategory({ name: 'Gestión Pública' })
    const tag = await service.createTag({ name: 'Medio Ambiente' })

    expect(category.slug).toBe('gestion-publica')
    expect(tag.slug).toBe('medio-ambiente')
  })

  it('elimina y restaura noticias con revalidación', async () => {
    const { service, repository, jobQueue } = setup()
    await service.delete(NEWS_ID, actor)
    expect(repository.softDelete).toHaveBeenCalledWith(NEWS_ID)

    const restored = await service.restore(NEWS_ID, actor)
    expect(restored.id).toBe(NEWS_ID)
    expect(jobQueue.enqueueContentRevalidation).toHaveBeenCalledTimes(2)
  })

  it('genera RSS con noticias publicadas y XML escapado', async () => {
    const { service, repository } = setup()
    const feed = await service.rss()

    expect(repository.list).toHaveBeenCalledWith(
      expect.objectContaining({ publishedOnly: true, limit: 50 }),
    )
    expect(feed).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    expect(feed).toContain('Noticias &amp; más')
    expect(feed).toContain('https://cpgmae.test/noticias/noticias-y-mas')
    expect(feed).toContain('<category>Noticias</category>')
  })

  it('filtra listados públicos por etiqueta sin incluir eliminadas', async () => {
    const { service, repository } = setup()
    await service.listPublic({ page: 1, pageSize: 20, tag: 'actualidad' })

    expect(repository.list).toHaveBeenCalledWith(
      expect.objectContaining({ tag: 'actualidad', publishedOnly: true }),
    )
  })

  it('cubre portada, errores de creación y contenido vacío', async () => {
    const { service, repository, mediaService } = setup()

    await expect(
      service.create({ ...input, bodyHtml: '<script>x</script>' }, actor),
    ).rejects.toThrow('vacío')
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('slug')
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('reservada')

    mediaService.findById.mockResolvedValueOnce(undefined as never)
    await expect(
      service.create({ ...input, coverMediaId: '523e4567-e89b-42d3-a456-426614174000' }, actor),
    ).rejects.toThrow('portada')

    const created = await service.create(
      {
        ...input,
        coverMediaId: '423e4567-e89b-42d3-a456-426614174000',
      },
      actor,
    )
    expect(created.coverMediaId).toBe('423e4567-e89b-42d3-a456-426614174000')
    expect(mediaService.setVisibility).toHaveBeenCalledWith(
      '423e4567-e89b-42d3-a456-426614174000',
      'public',
    )
  })

  it('cubre actualización completa, errores y vista previa', async () => {
    const { service, repository } = setup()
    const updated = await service.update(
      NEWS_ID,
      {
        title: 'Actualizada',
        section: undefined,
        excerpt: null,
        bodyHtml: '<h2>Nuevo</h2><p>Texto</p>',
        coverMediaId: null,
        author: 'Autor',
        source: 'Fuente',
        isFeatured: true,
        publishedAt: new Date(Date.now() + 86_400_000).toISOString(),
        categoryIds: [CATEGORY_ID, CATEGORY_ID],
        tagIds: [TAG_ID, TAG_ID],
      } as never,
      actor,
    )
    expect(updated.status).toBe('scheduled')
    expect(updated.isFeatured).toBe(true)
    expect(repository.replaceCategories).toHaveBeenCalledWith(NEWS_ID, [CATEGORY_ID])
    expect(repository.replaceTags).toHaveBeenCalledWith(NEWS_ID, [TAG_ID])

    repository.findById.mockResolvedValueOnce(articleRow({ deletedAt: new Date() }))
    await expect(service.update(NEWS_ID, { title: 'X' }, actor)).rejects.toThrow('eliminada')
    repository.findById.mockResolvedValueOnce(articleRow())
    await expect(service.update(NEWS_ID, { categoryIds: [] }, actor)).rejects.toThrow(
      'al menos una categoría',
    )
    repository.findById.mockResolvedValueOnce(articleRow())
    repository.findTagsByIds.mockResolvedValueOnce([])
    await expect(
      service.update(NEWS_ID, { tagIds: ['523e4567-e89b-42d3-a456-426614174000'] }, actor),
    ).rejects.toThrow('etiquetas')
    repository.findById.mockResolvedValueOnce(articleRow())
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.update(NEWS_ID, { slug: 'otro-slug' }, actor)).rejects.toThrow('slug')
    repository.findById.mockResolvedValueOnce(articleRow())
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.update(NEWS_ID, { slug: 'otro-slug' }, actor)).rejects.toThrow('reservada')

    repository.findById.mockResolvedValueOnce(articleRow({ deletedAt: new Date() }))
    await expect(service.preview(NEWS_ID)).rejects.toThrow('No se encontró')

    repository.categoriesFor.mockResolvedValueOnce([])
    await expect(service.getBySlug('noticias-y-mas')).rejects.toThrow('No se encontró')
  })

  it('cubre restauración, listados y conflictos de URLs', async () => {
    const { service, repository } = setup()
    await expect(service.restore(NEWS_ID, actor)).resolves.toMatchObject({ id: NEWS_ID })

    repository.findById.mockResolvedValueOnce(articleRow({ deletedAt: new Date() }))
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.restore(NEWS_ID, actor)).rejects.toThrow('reasignada')
    repository.findById.mockResolvedValueOnce(articleRow({ deletedAt: new Date() }))
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.restore(NEWS_ID, actor)).rejects.toThrow('reasignada')

    expect(
      (await service.listCategories({ page: 1, pageSize: 20, includeDeleted: true })).items,
    ).toHaveLength(1)
    expect((await service.listTags({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    repository.findById.mockResolvedValueOnce(undefined as never)
    await expect(service.getById('00000000-0000-4000-8000-000000000000')).rejects.toThrow(
      'No se encontró',
    )
  })

  it('cubre CRUD de categorías y etiquetas con conflictos', async () => {
    const { service, repository } = setup()
    await expect(service.createCategory({ name: '!!!' })).rejects.toThrow('no es válido')
    repository.categorySlugExists.mockResolvedValueOnce(true)
    await expect(service.createCategory({ name: 'Noticias' })).rejects.toThrow('ya existe')
    await expect(service.createTag({ name: '!!!' })).rejects.toThrow('no es válido')
    repository.tagSlugExists.mockResolvedValueOnce(true)
    await expect(service.createTag({ name: 'Actualidad' })).rejects.toThrow('ya existe')

    const category = await service.updateCategory(CATEGORY_ID, { description: 'Nueva' })
    expect(category.description).toBe('Nueva')
    repository.categorySlugExists.mockResolvedValueOnce(true)
    await expect(service.updateCategory(CATEGORY_ID, { name: 'Otra' })).rejects.toThrow('ya existe')
    repository.findCategoryById.mockResolvedValueOnce(undefined as never)
    await expect(service.updateCategory(CATEGORY_ID, { name: 'Otra' })).rejects.toThrow(
      'No se encontró',
    )

    repository.countNewsByCategory.mockResolvedValueOnce(1)
    await expect(service.deleteCategory(CATEGORY_ID)).rejects.toThrow('noticias asociadas')
    await expect(service.deleteCategory(CATEGORY_ID)).resolves.toBeUndefined()
    repository.findCategoryById.mockResolvedValueOnce(undefined as never)
    await expect(service.deleteCategory(CATEGORY_ID)).rejects.toThrow('No se encontró')

    const tag = await service.updateTag(TAG_ID, { name: 'Actualidad' })
    expect(tag.slug).toBe('actualidad')
    repository.tagSlugExists.mockResolvedValueOnce(true)
    await expect(service.updateTag(TAG_ID, { name: 'Otra' })).rejects.toThrow('ya existe')
    repository.findTagById.mockResolvedValueOnce(undefined as never)
    await expect(service.updateTag(TAG_ID, { name: 'Otra' })).rejects.toThrow('No se encontró')

    repository.countNewsByTag.mockResolvedValueOnce(1)
    await expect(service.deleteTag(TAG_ID)).rejects.toThrow('noticias asociadas')
    await expect(service.deleteTag(TAG_ID)).resolves.toBeUndefined()
    repository.findTagById.mockResolvedValueOnce(undefined as never)
    await expect(service.deleteTag(TAG_ID)).rejects.toThrow('No se encontró')
  })
})
