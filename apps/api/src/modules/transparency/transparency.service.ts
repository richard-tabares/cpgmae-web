import type {
  CreateTransparencyItemInput,
  ReorderTransparencyItemsInput,
  TransparencyActiveContent,
  TransparencyActiveContentQuery,
  TransparencyContentType,
  TransparencyItem,
  TransparencyLandingSection,
  TransparencySection,
  TransparencySectionDetail,
  UpdateTransparencySectionInput,
} from '@cpgmae/contracts/mission'
import type { AuditService } from '../auth/audit.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import type { createTransparencyRepository } from './transparency.repository.js'

type TransparencyRepository = ReturnType<typeof createTransparencyRepository>
type SectionRow = Awaited<ReturnType<TransparencyRepository['listSections']>>[number]
type ItemRow = Awaited<ReturnType<TransparencyRepository['listItems']>>[number]
type ContentRow = Awaited<ReturnType<TransparencyRepository['findContents']>>[number]

function contentKey(contentType: string, contentId: string) {
  return `${contentType}:${contentId}`
}

export function createTransparencyService({
  repository,
  audit,
}: {
  repository: TransparencyRepository
  audit: AuditService
}) {
  function toItem(row: ItemRow, content?: ContentRow): TransparencyItem {
    return {
      id: row.id,
      sectionId: row.sectionId,
      contentType: row.contentType as TransparencyContentType,
      contentId: row.contentId,
      position: row.position,
      contentTitle: content?.title ?? 'Contenido no disponible',
      contentSummary: content?.summary ?? null,
      contentUrl: content?.url ?? '#',
      contentPublishedAt: content?.publishedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function isVisible(content: ContentRow) {
    if (content.publishedAt !== null && content.publishedAt.getTime() > Date.now()) return false
    if (content.contentType === 'document') {
      return (
        content.documentDeletedAt === null &&
        content.mediaDeletedAt === null &&
        content.mediaVisibility === 'public'
      )
    }
    return true
  }

  async function hydrate(rows: ItemRow[]) {
    const contents = await repository.findContents(rows)
    const byKey = new Map(
      contents.map((content) => [contentKey(content.contentType, content.contentId), content]),
    )
    return {
      contents,
      items: rows.map((row) => toItem(row, byKey.get(contentKey(row.contentType, row.contentId)))),
    }
  }

  function toSection(
    row: SectionRow,
    itemCount: number,
    recentItems: TransparencyItem[],
  ): TransparencySection {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      description: row.description,
      position: row.position,
      isMandatory: row.isMandatory,
      legalBasis: row.legalBasis,
      notApplicable: row.notApplicable,
      justification: row.justification,
      itemCount,
      recentItems,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function omitItems(section: TransparencyLandingSection): TransparencySection {
    return {
      id: section.id,
      code: section.code,
      name: section.name,
      description: section.description,
      position: section.position,
      isMandatory: section.isMandatory,
      legalBasis: section.legalBasis,
      notApplicable: section.notApplicable,
      justification: section.justification,
      itemCount: section.itemCount,
      recentItems: section.recentItems,
      createdAt: section.createdAt,
      updatedAt: section.updatedAt,
    }
  }

  async function buildSections(): Promise<TransparencyLandingSection[]> {
    const [sections, itemRows] = await Promise.all([
      repository.listSections(),
      repository.listItems(),
    ])
    const { contents, items } = await hydrate(itemRows)
    const visibleKeys = new Set(
      contents
        .filter(isVisible)
        .map((content) => contentKey(content.contentType, content.contentId)),
    )
    return sections.map((section) => {
      const sectionItems = items
        .filter(
          (item) =>
            item.sectionId === section.id &&
            visibleKeys.has(contentKey(item.contentType, item.contentId)),
        )
        .sort((left, right) => {
          const leftDate = left.contentPublishedAt ?? left.createdAt
          const rightDate = right.contentPublishedAt ?? right.createdAt
          return rightDate.localeCompare(leftDate)
        })
      const recentItems = sectionItems.slice(0, 3)
      return {
        ...toSection(section, sectionItems.length, recentItems),
        items: sectionItems,
      }
    })
  }

  async function requireSectionByCode(code: string) {
    const row = await repository.findSectionByCode(code)
    if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la sección.')
    return row
  }

  async function requireContent(contentType: string, contentId: string) {
    const [content] = await repository.findContents([{ contentType, contentId }])
    if (content === undefined) {
      throw new AppError('VALIDATION_ERROR', 'El contenido no existe o está eliminado.')
    }
    return content
  }

  async function searchContents(
    query: TransparencyActiveContentQuery,
  ): Promise<{ items: TransparencyActiveContent[] }> {
    const rows = await repository.listActiveContents({
      contentType: query.contentType,
      ...(query.q === undefined ? {} : { q: query.q }),
    })
    const now = Date.now()
    return {
      items: rows.map((row) => {
        const status =
          row.publishedAt === null
            ? 'draft'
            : row.publishedAt.getTime() > now
              ? 'scheduled'
              : 'published'
        return {
          contentId: row.contentId,
          contentType: row.contentType as TransparencyContentType,
          title: row.title,
          contentPublishedAt: row.publishedAt?.toISOString() ?? null,
          status,
          url: row.url,
        }
      }),
    }
  }

  async function buildDetail(code: string): Promise<TransparencySectionDetail> {
    const section = await requireSectionByCode(code)
    const row = await repository.findSectionById(section.id)
    if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la sección.')
    const itemRows = await repository.listItems([row.id])
    const { contents, items } = await hydrate(itemRows)
    const visibleKeys = new Set(
      contents
        .filter(isVisible)
        .map((content) => contentKey(content.contentType, content.contentId)),
    )
    const visibleItems = items.filter((item) =>
      visibleKeys.has(contentKey(item.contentType, item.contentId)),
    )
    return {
      ...toSection(row, visibleItems.length, visibleItems.slice(0, 3)),
      items: visibleItems,
    }
  }

  return {
    landing: async () => ({ sections: await buildSections() }),
    getSection: buildDetail,
    listSections: async () => ({
      sections: (await buildSections()).map(omitItems),
    }),
    updateSection: async (id: string, input: UpdateTransparencySectionInput, actor: Actor) => {
      const current = await repository.findSectionById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró la sección.')
      const notApplicable = input.notApplicable ?? current.notApplicable
      const justification =
        input.justification === undefined ? current.justification : input.justification
      if (notApplicable && (justification === null || justification.trim().length === 0)) {
        throw new AppError(
          'VALIDATION_ERROR',
          'La justificación es obligatoria cuando la sección no aplica.',
        )
      }
      const row = await repository.updateSection(id, {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.description === undefined ? {} : { description: input.description }),
        ...(input.notApplicable === undefined ? {} : { notApplicable: input.notApplicable }),
        justification: notApplicable ? (justification?.trim() ?? null) : null,
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la sección.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'transparency_section.updated',
        entityType: 'transparency_sections',
        entityId: id,
        after: { notApplicable: row.notApplicable, justification: row.justification },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return buildDetail(row.code)
    },
    deleteSection: () =>
      Promise.reject(
        new AppError('CONFLICT', 'Las secciones de Transparencia no se pueden eliminar.'),
      ),
    searchContents,
    listItems: async (sectionId?: string) => {
      const rows = await repository.listItems(sectionId === undefined ? undefined : [sectionId])
      return { items: (await hydrate(rows)).items }
    },
    createItem: async (input: CreateTransparencyItemInput, actor: Actor) => {
      const section = await repository.findSectionById(input.sectionId)
      if (section === undefined) throw new AppError('NOT_FOUND', 'No se encontró la sección.')
      const content = await requireContent(input.contentType, input.contentId)
      if (
        (await repository.findItem(input.sectionId, input.contentType, input.contentId)) !==
        undefined
      ) {
        throw new AppError('CONFLICT', 'El contenido ya está asociado a la sección.')
      }
      const position = input.position ?? (await repository.maxPosition(input.sectionId)) + 1
      const row = await repository.createItem({ ...input, position })
      if (row === undefined)
        throw new AppError('INTERNAL_ERROR', 'No se pudo asociar el contenido.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'transparency_item.created',
        entityType: 'transparency_items',
        entityId: row.id,
        after: { sectionId: row.sectionId, contentType: row.contentType },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toItem(row, content)
    },
    reorderItems: async (input: ReorderTransparencyItemsInput, actor: Actor) => {
      const ids = input.items.map((item) => item.id)
      const rows = await repository.findItemsByIds(ids)
      if (rows.length !== ids.length) {
        throw new AppError('VALIDATION_ERROR', 'Uno o más ítems no existen.')
      }
      await repository.reorderItems(input.items)
      await audit.record({
        actorUserId: actor.userId,
        action: 'transparency_item.reordered',
        entityType: 'transparency_items',
        after: { items: input.items },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    deleteItem: async (id: string, actor: Actor) => {
      const row = await repository.findItemById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el ítem.')
      await repository.deleteItem(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'transparency_item.deleted',
        entityType: 'transparency_items',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type TransparencyService = ReturnType<typeof createTransparencyService>
