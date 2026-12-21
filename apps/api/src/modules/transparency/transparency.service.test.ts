/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import { createTransparencyService } from './transparency.service.js'

const SECTION_ID = '123e4567-e89b-42d3-a456-426614174000'
const SUBSECTION_ID = '223e4567-e89b-42d3-a456-426614174000'
const SUBSECTION_TWO_ID = '323e4567-e89b-42d3-a456-426614174000'
const ITEM_ID = '423e4567-e89b-42d3-a456-426614174000'
const NORM_ID = '523e4567-e89b-42d3-a456-426614174000'
const MEDIA_ID = '623e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '723e4567-e89b-42d3-a456-426614174000' }

function sectionRow(overrides: Record<string, unknown> = {}) {
  return {
    id: SECTION_ID,
    code: 'normatividad',
    name: 'Normatividad',
    description: null,
    position: 2,
    isMandatory: true,
    legalBasis: 'Ley',
    notApplicable: false,
    justification: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

function subsectionRow(overrides: Record<string, unknown> = {}) {
  return {
    id: SUBSECTION_ID,
    sectionId: SECTION_ID,
    name: 'Normas vigentes',
    description: 'Normatividad publicada.',
    position: 0,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

function itemRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ITEM_ID,
    subsectionId: SUBSECTION_ID,
    contentType: 'norm',
    contentId: NORM_ID,
    linkTitle: null,
    linkUrl: null,
    linkSummary: null,
    position: 0,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

function mediaRow(overrides: Record<string, unknown> = {}) {
  return {
    id: MEDIA_ID,
    storageKey: 'documents/informe.pdf',
    originalName: 'informe.pdf',
    mimeType: 'application/pdf',
    extension: 'pdf',
    sizeBytes: 1024,
    checksumSha256: 'a'.repeat(64),
    kind: 'document',
    visibility: 'public',
    width: null,
    height: null,
    thumbnailKey: null,
    altText: null,
    caption: null,
    credit: null,
    title: 'Informe de gestión',
    description: 'Informe anual.',
    documentType: 'informe',
    publicationDate: '2026-01-15',
    source: null,
    author: null,
    accessibilityChecked: true,
    accessibilityNotes: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

type ContentFixture = {
  contentType: string
  contentId: string
  title: string
  summary: string | null
  url: string
  publishedAt: Date | null
}

type ActiveContentFixture = {
  contentId: string
  contentType: string
  title: string
  url: string
  publishedAt: Date | null
}

function setup() {
  let section: Record<string, unknown> = sectionRow()
  let subsection: Record<string, unknown> = subsectionRow()
  const subsections: Record<string, unknown>[] = [subsection]
  const items: Record<string, unknown>[] = [itemRow()]
  const mediaRows: Record<string, unknown>[] = [mediaRow()]
  const contents: ContentFixture[] = [
    {
      contentType: 'norm',
      contentId: NORM_ID,
      title: 'Norma',
      summary: null,
      url: '/normatividad/norma',
      publishedAt: new Date('2026-01-15T00:00:00.000Z'),
    },
  ]
  const repository = {
    listSections: vi.fn(async () => [section]),
    listSubsections: vi.fn(async () => subsections),
    listItems: vi.fn(async () => items),
    findItemsByIds: vi.fn(async (ids: string[]) =>
      items.filter((item) => ids.includes(String(item.id))),
    ),
    findSubsectionsByIds: vi.fn(async (ids: string[]) =>
      subsections.filter((item) => ids.includes(String(item.id))),
    ),
    findSectionByCode: vi.fn(async (): Promise<Record<string, unknown> | undefined> => section),
    findSectionById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => section),
    updateSection: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      section = { ...section, ...patch }
      return section
    }),
    findSubsectionById: vi.fn(async (id: string): Promise<Record<string, unknown> | undefined> =>
      id === SUBSECTION_TWO_ID ? undefined : subsection,
    ),
    createSubsection: vi.fn(async (values: Record<string, unknown>) => {
      const row = subsectionRow({ ...values, id: 'f23e4567-e89b-42d3-a456-426614174000' })
      return row
    }),
    updateSubsection: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      subsection = { ...subsection, ...patch }
      return subsection
    }),
    deleteSubsection: vi.fn(async () => subsection),
    maxSubsectionPosition: vi.fn(async () => 0),
    reorderSubsections: vi.fn(async () => undefined),
    findItemById: vi.fn(async (id: string): Promise<Record<string, unknown> | undefined> =>
      items.find((item) => item.id === id),
    ),
    findItem: vi.fn(async (): Promise<Record<string, unknown> | undefined> =>
      items.find((item) => item.subsectionId === subsection.id && item.contentType === 'norm'),
    ),
    findItemBySubsection: vi.fn(async (): Promise<Record<string, unknown> | undefined> => undefined),
    createItem: vi.fn(async (values: Record<string, unknown>) => {
      const row = itemRow(values)
      items.push(row)
      return row
    }),
    deleteItem: vi.fn(async () => undefined),
    findContents: vi.fn(async () => contents),
    listActiveContents: vi.fn(async (): Promise<ActiveContentFixture[]> => [
      {
        contentId: NORM_ID,
        contentType: 'norm',
        title: 'Norma',
        url: '/normatividad/norma',
        publishedAt: new Date('2026-01-15T00:00:00.000Z'),
      },
    ]),
    listActiveMedia: vi.fn(async () => mediaRows),
    findMediaByIds: vi.fn(async () => mediaRows),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createTransparencyService({ repository: repository as never, audit })
  return { service, repository, audit, items, subsections, contents, mediaRows }
}

describe('servicio de transparencia', () => {
  it('construye la landing jerárquica y el detalle con ítems planos', async () => {
    const { service } = setup()
    const landing = await service.landing()
    expect(landing.sections[0]).toMatchObject({ itemCount: 1, code: 'normatividad' })
    expect(landing.sections[0]?.subsections[0]?.name).toBe('Normas vigentes')
    expect(landing.sections[0]?.subsections[0]?.items[0]?.contentTitle).toBe('Norma')

    const detail = await service.getSection('normatividad')
    expect(detail.itemCount).toBe(1)
    expect(detail.items[0]?.contentTitle).toBe('Norma')
    expect(detail.subsections[0]).not.toHaveProperty('items')

    const summaries = await service.listSections()
    expect(summaries.sections[0]?.subsections[0]).not.toHaveProperty('items')
    expect(summaries.sections[0]?.itemCount).toBe(1)
  })

  it('devuelve ítems visibles de contenido, medios y enlaces y excluye no publicados o privados', async () => {
    const { service, items, contents, mediaRows } = setup()
    const SECOND_CONTENT_ID = '823e4567-e89b-42d3-a456-426614174000'
    contents.push({
      contentType: 'page',
      contentId: SECOND_CONTENT_ID,
      title: 'Contenido futuro',
      summary: null,
      url: '/institucional/futuro',
      publishedAt: new Date('2099-01-01T00:00:00.000Z'),
    })
    mediaRows.push(
      mediaRow({ id: '923e4567-e89b-42d3-a456-426614174000', visibility: 'private' }),
      mediaRow({ id: 'a23e4567-e89b-42d3-a456-426614174000', deletedAt: new Date() }),
    )
    items.push(
      itemRow({
        id: 'b23e4567-e89b-42d3-a456-426614174000',
        contentType: 'page',
        contentId: SECOND_CONTENT_ID,
        position: 1,
      }),
      itemRow({
        id: 'c23e4567-e89b-42d3-a456-426614174000',
        contentType: 'media',
        contentId: MEDIA_ID,
        position: 2,
      }),
      itemRow({
        id: 'd23e4567-e89b-42d3-a456-426614174000',
        contentType: 'media',
        contentId: '923e4567-e89b-42d3-a456-426614174000',
        position: 3,
      }),
      itemRow({
        id: 'e23e4567-e89b-42d3-a456-426614174000',
        contentType: 'link',
        contentId: null,
        linkTitle: 'Portal externo',
        linkUrl: 'https://example.test',
        linkSummary: 'Enlace de interés.',
        position: 4,
      }),
      itemRow({
        id: 'f23e4567-e89b-42d3-a456-426614174000',
        contentType: 'link',
        contentId: null,
        linkTitle: 'Ruta interna',
        linkUrl: '/institucional',
        position: 5,
      }),
    )

    const landing = await service.landing()
    const subsection = landing.sections[0]?.subsections[0]
    const titles = subsection?.items.map((item) => item.contentTitle) ?? []
    expect(titles).toContain('Norma')
    expect(titles).toContain('Informe de gestión')
    expect(titles).toContain('Portal externo')
    expect(titles).toContain('Ruta interna')
    expect(titles).not.toContain('Contenido futuro')
    expect(subsection?.items.filter((item) => item.contentType === 'media')).toHaveLength(1)
    const external = subsection?.items.find((item) => item.contentTitle === 'Portal externo')
    expect(external?.isExternal).toBe(true)
    expect(external?.contentUrl).toBe('https://example.test')
    const internal = subsection?.items.find((item) => item.contentTitle === 'Ruta interna')
    expect(internal?.isExternal).toBe(false)
  })

  it('exige justificación y protege la eliminación de secciones', async () => {
    const { service } = setup()
    await expect(service.updateSection(SECTION_ID, { notApplicable: true }, actor)).rejects.toThrow(
      'justificación',
    )
    await expect(
      service.updateSection(
        SECTION_ID,
        { notApplicable: true, justification: 'No aplica.' },
        actor,
      ),
    ).resolves.toMatchObject({ notApplicable: true, justification: 'No aplica.' })
    await expect(
      service.updateSection(SECTION_ID, { notApplicable: false }, actor),
    ).resolves.toMatchObject({ justification: null })
    await expect(service.deleteSection()).rejects.toMatchObject({ code: 'CONFLICT' })
  })

  it('crea, actualiza, elimina y reordena subsecciones con auditoría', async () => {
    const { service, repository, audit } = setup()
    const created = await service.createSubsection(
      SECTION_ID,
      { name: 'Normas', description: 'Vigentes' },
      actor,
    )
    expect(created).toMatchObject({ name: 'Normas', description: 'Vigentes', position: 1 })
    await service.updateSubsection(SUBSECTION_ID, { name: 'Normas actualizadas' }, actor)
    await service.deleteSubsection(SUBSECTION_ID, actor)
    await service.reorderSubsections({ items: [{ id: SUBSECTION_ID, position: 0 }] }, actor)
    expect(repository.createSubsection).toHaveBeenCalled()
    expect(repository.updateSubsection).toHaveBeenCalled()
    expect(repository.deleteSubsection).toHaveBeenCalledWith(SUBSECTION_ID)
    expect(repository.reorderSubsections).toHaveBeenCalled()
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'transparency_subsection.created' }),
    )
  })

  it('valida contenido, medios, duplicados, enlaces y orden de ítems', async () => {
    const { service, repository } = setup()
    await expect(
      service.createItem(
        { subsectionId: SUBSECTION_ID, contentType: 'norm', contentId: NORM_ID },
        actor,
      ),
    ).rejects.toMatchObject({ code: 'CONFLICT' })

    repository.findContents.mockResolvedValueOnce([])
    await expect(
      service.createItem(
        { subsectionId: SUBSECTION_ID, contentType: 'contract', contentId: NORM_ID },
        actor,
      ),
    ).rejects.toThrow('no existe')

    repository.findMediaByIds.mockResolvedValueOnce([])
    await expect(
      service.createItem(
        { subsectionId: SUBSECTION_ID, contentType: 'media', contentId: MEDIA_ID },
        actor,
      ),
    ).rejects.toThrow('medio no existe')

    repository.findItem.mockResolvedValueOnce(undefined)
    await expect(
      service.createItem(
        {
          subsectionId: SUBSECTION_ID,
          contentType: 'link',
          title: 'Portal externo',
          url: 'https://example.test',
          summary: 'Enlace',
        },
        actor,
      ),
    ).resolves.toMatchObject({
      contentType: 'link',
      contentTitle: 'Portal externo',
      contentUrl: 'https://example.test',
      isExternal: true,
    })

    repository.findItem.mockResolvedValueOnce(undefined)
    repository.findContents.mockResolvedValueOnce([
      {
        contentType: 'contract',
        contentId: NORM_ID,
        title: 'Contrato',
        summary: null,
        url: '/contratacion/contrato',
        publishedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    ])
    await expect(
      service.createItem(
        { subsectionId: SUBSECTION_ID, contentType: 'contract', contentId: NORM_ID },
        actor,
      ),
    ).resolves.toMatchObject({ position: 0 })

    await expect(service.deleteItem('no-existe', actor)).rejects.toThrow('No se encontró')
  })

  it('rechaza agregar un segundo ítem a una subsección', async () => {
    const { service, repository } = setup()
    repository.findItemBySubsection.mockResolvedValueOnce(itemRow())
    await expect(
      service.createItem(
        {
          subsectionId: SUBSECTION_ID,
          contentType: 'link',
          title: 'Segundo enlace',
          url: '/institucional',
        },
        actor,
      ),
    ).rejects.toMatchObject({ code: 'CONFLICT' })
  })

  it('rechaza subsecciones inexistentes al crear ítems', async () => {
    const { service, repository } = setup()
    await expect(
      service.createItem(
        {
          subsectionId: SUBSECTION_TWO_ID,
          contentType: 'link',
          title: 'Enlace',
          url: '/institucional',
        },
        actor,
      ),
    ).rejects.toThrow('No se encontró la subsección')
    repository.findSectionByCode.mockResolvedValueOnce(undefined)
    await expect(service.getSection('no-existe')).rejects.toThrow('No se encontró')
  })

  it('busca contenido activo y medios con su estado y visibilidad', async () => {
    const { service, repository } = setup()
    repository.listActiveContents.mockResolvedValueOnce([
      {
        contentId: NORM_ID,
        contentType: 'page',
        title: 'Borrador',
        url: '/institucional/borrador',
        publishedAt: null,
      },
      {
        contentId: ITEM_ID,
        contentType: 'page',
        title: 'Programada',
        url: '/institucional/programada',
        publishedAt: new Date('2099-01-01T00:00:00.000Z'),
      },
      {
        contentId: SECTION_ID,
        contentType: 'page',
        title: 'Publicada',
        url: '/institucional/publicada',
        publishedAt: new Date('2025-01-01T00:00:00.000Z'),
      },
    ])
    const result = await service.searchContents({ contentType: 'page' })
    expect(result.items.map((item) => item.status)).toEqual(['draft', 'scheduled', 'published'])

    const mediaResult = await service.searchContents({ contentType: 'media', q: 'informe' })
    expect(mediaResult.items[0]).toMatchObject({
      contentId: MEDIA_ID,
      contentType: 'media',
      title: 'Informe de gestión',
      status: 'public',
      detail: 'Documento',
    })
    expect(repository.listActiveMedia).toHaveBeenCalledWith({ q: 'informe' })
  })
})
