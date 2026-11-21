/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import { createTransparencyService } from './transparency.service.js'

const SECTION_ID = '123e4567-e89b-42d3-a456-426614174000'
const ITEM_ID = '223e4567-e89b-42d3-a456-426614174000'
const NORM_ID = '323e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '523e4567-e89b-42d3-a456-426614174000' }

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

function itemRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ITEM_ID,
    sectionId: SECTION_ID,
    contentType: 'norm',
    contentId: NORM_ID,
    position: 0,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

function setup() {
  let section: Record<string, unknown> = sectionRow()
  const items: Record<string, unknown>[] = [itemRow()]
  const contents = [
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
    countsBySection: vi.fn(async () => [{ sectionId: SECTION_ID, total: 1 }]),
    listItems: vi.fn(async () => items),
    findItemsByIds: vi.fn(async (ids: string[]) =>
      items.filter((item) => ids.includes(String(item.id))),
    ),
    findSectionByCode: vi.fn(async (): Promise<Record<string, unknown> | undefined> => section),
    findSectionById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => section),
    updateSection: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      section = { ...section, ...patch }
      return section
    }),
    findItemById: vi.fn(async (id: string): Promise<Record<string, unknown> | undefined> =>
      items.find((item) => item.id === id),
    ),
    findItem: vi.fn(async (): Promise<Record<string, unknown> | undefined> =>
      items.find((item) => item.sectionId === section.id && item.contentType === 'norm'),
    ),
    maxPosition: vi.fn(async () => 0),
    createItem: vi.fn(async (values: Record<string, unknown>) => {
      const row = itemRow(values)
      items.push(row)
      return row
    }),
    deleteItem: vi.fn(async () => undefined),
    reorderItems: vi.fn(async () => undefined),
    findContents: vi.fn(async () => contents),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createTransparencyService({ repository: repository as never, audit })
  return { service, repository, items }
}

describe('servicio de transparencia', () => {
  it('construye la landing y el detalle con conteos y contenidos recientes', async () => {
    const { service } = setup()
    const landing = await service.landing()
    expect(landing.sections[0]).toMatchObject({ itemCount: 1, code: 'normatividad' })
    expect(landing.sections[0]?.recentItems[0]?.contentTitle).toBe('Norma')
    await expect(service.getSection('normatividad')).resolves.toMatchObject({ itemCount: 1 })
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

  it('valida contenido, duplicados y orden de ítems', async () => {
    const { service, repository } = setup()
    await expect(
      service.createItem({ sectionId: SECTION_ID, contentType: 'norm', contentId: NORM_ID }, actor),
    ).rejects.toMatchObject({ code: 'CONFLICT' })
    repository.findContents.mockResolvedValueOnce([])
    await expect(
      service.createItem(
        { sectionId: SECTION_ID, contentType: 'contract', contentId: NORM_ID },
        actor,
      ),
    ).rejects.toThrow('no existe')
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
    repository.findItem.mockResolvedValueOnce(undefined)
    await expect(
      service.createItem(
        { sectionId: SECTION_ID, contentType: 'contract', contentId: NORM_ID },
        actor,
      ),
    ).resolves.toMatchObject({ position: 1 })
    await expect(
      service.reorderItems({ items: [{ id: 'no-existe', position: 0 }] }, actor),
    ).rejects.toThrow('no existen')
    await expect(service.deleteItem('no-existe', actor)).rejects.toThrow('No se encontró')
  })

  it('rechaza contenido programado y secciones inexistentes', async () => {
    const { service, repository } = setup()
    repository.findContents.mockResolvedValueOnce([
      {
        contentType: 'page',
        contentId: NORM_ID,
        title: 'Futura',
        summary: null,
        url: '/otra/futura',
        publishedAt: new Date('2099-01-01T00:00:00.000Z'),
      },
    ])
    await expect(
      service.createItem({ sectionId: SECTION_ID, contentType: 'page', contentId: NORM_ID }, actor),
    ).rejects.toThrow('no publicado')
    repository.findSectionByCode.mockResolvedValueOnce(undefined)
    await expect(service.getSection('no-existe')).rejects.toThrow('No se encontró')
  })
})
