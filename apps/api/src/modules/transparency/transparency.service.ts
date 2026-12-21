import type {
  CreateTransparencyItemInput,
  CreateTransparencySubsectionInput,
  ReorderTransparencySubsectionsInput,
  TransparencyActiveContent,
  TransparencyActiveContentQuery,
  TransparencyContentType,
  TransparencyItem,
  TransparencyLandingSection,
  TransparencyLandingSubsection,
  TransparencyLinkedContentType,
  TransparencySection,
  TransparencySectionDetail,
  TransparencySubsection,
  UpdateTransparencySectionInput,
  UpdateTransparencySubsectionInput,
} from '@cpgmae/contracts/mission'
import type { AuditService } from '../auth/audit.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import type { createTransparencyRepository } from './transparency.repository.js'

type TransparencyRepository = ReturnType<typeof createTransparencyRepository>
type SectionRow = Awaited<ReturnType<TransparencyRepository['listSections']>>[number]
type SubsectionRow = Awaited<ReturnType<TransparencyRepository['listSubsections']>>[number]
type ItemRow = Awaited<ReturnType<TransparencyRepository['listItems']>>[number]
type ContentRow = Awaited<ReturnType<TransparencyRepository['findContents']>>[number]
type MediaRow = Awaited<ReturnType<TransparencyRepository['findMediaByIds']>>[number]

type ResolvedItem = {
  item: TransparencyItem
  visible: boolean
}

function contentKey(contentType: string, contentId: string) {
  return `${contentType}:${contentId}`
}

function normalizeDescription(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

function sortByNewest(items: TransparencyItem[]) {
  return [...items].sort((left, right) => {
    const leftDate = left.contentPublishedAt ?? left.createdAt
    const rightDate = right.contentPublishedAt ?? right.createdAt
    const comparison = rightDate.localeCompare(leftDate)
    return comparison === 0 ? left.position - right.position : comparison
  })
}

function isVisibleContent(content: ContentRow) {
  return content.publishedAt === null || content.publishedAt.getTime() <= Date.now()
}

type MediaDisplay = {
  originalName: string
  title: string | null
  caption: string | null
  altText: string | null
  description: string | null
  publicationDate: string | null
  createdAt: Date
}

function mediaTitle(media: MediaDisplay) {
  return media.title ?? media.caption ?? media.altText ?? media.originalName
}

function mediaSummary(media: MediaDisplay) {
  return media.description ?? media.caption ?? media.altText
}

function mediaPublishedAt(media: MediaDisplay) {
  if (media.publicationDate !== null) return `${media.publicationDate}T00:00:00.000Z`
  return media.createdAt.toISOString()
}

export function createTransparencyService({
  repository,
  audit,
}: {
  repository: TransparencyRepository
  audit: AuditService
}) {
  function resolveItem(
    row: ItemRow,
    contents: Map<string, ContentRow>,
    media: Map<string, MediaRow>,
  ): ResolvedItem {
    if (row.contentType === 'link') {
      const url = row.linkUrl ?? '#'
      return {
        visible: true,
        item: {
          id: row.id,
          subsectionId: row.subsectionId,
          contentType: 'link',
          contentId: null,
          position: row.position,
          contentTitle: row.linkTitle ?? 'Enlace',
          contentSummary: row.linkSummary,
          contentUrl: url,
          contentPublishedAt: null,
          isExternal: /^https?:\/\//i.test(url),
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
        },
      }
    }

    if (row.contentType === 'media') {
      const found = row.contentId === null ? undefined : media.get(row.contentId)
      if (found === undefined) {
        return {
          visible: false,
          item: {
            id: row.id,
            subsectionId: row.subsectionId,
            contentType: 'media',
            contentId: row.contentId,
            position: row.position,
            contentTitle: 'Medio no disponible',
            contentSummary: null,
            contentUrl: '#',
            contentPublishedAt: null,
            isExternal: false,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
          },
        }
      }
      return {
        visible: found.deletedAt === null && found.visibility === 'public',
        item: {
          id: row.id,
          subsectionId: row.subsectionId,
          contentType: 'media',
          contentId: row.contentId,
          position: row.position,
          contentTitle: mediaTitle(found),
          contentSummary: mediaSummary(found),
          contentUrl: `/api/v1/media/${found.id}`,
          contentPublishedAt: mediaPublishedAt(found),
          isExternal: false,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
        },
      }
    }

    const found =
      row.contentId === null
        ? undefined
        : contents.get(contentKey(row.contentType, row.contentId))
    if (found === undefined) {
      return {
        visible: false,
        item: {
          id: row.id,
          subsectionId: row.subsectionId,
          contentType: row.contentType as TransparencyContentType,
          contentId: row.contentId,
          position: row.position,
          contentTitle: 'Contenido no disponible',
          contentSummary: null,
          contentUrl: '#',
          contentPublishedAt: null,
          isExternal: false,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
        },
      }
    }
    return {
      visible: isVisibleContent(found),
      item: {
        id: row.id,
        subsectionId: row.subsectionId,
        contentType: row.contentType as TransparencyContentType,
        contentId: row.contentId,
        position: row.position,
        contentTitle: found.title,
        contentSummary: found.summary,
        contentUrl: found.url,
        contentPublishedAt: found.publishedAt?.toISOString() ?? null,
        isExternal: false,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      },
    }
  }

  async function hydrate(rows: ItemRow[]): Promise<ResolvedItem[]> {
    const contentRefs = rows
      .filter(
        (row) =>
          row.contentType !== 'link' &&
          row.contentType !== 'media' &&
          row.contentId !== null,
      )
      .map((row) => ({ contentType: row.contentType, contentId: row.contentId as string }))
    const mediaIds = [
      ...new Set(
        rows
          .filter((row) => row.contentType === 'media' && row.contentId !== null)
          .map((row) => row.contentId as string),
      ),
    ]
    const [contents, mediaRows] = await Promise.all([
      repository.findContents(contentRefs),
      repository.findMediaByIds(mediaIds),
    ])
    const contentMap = new Map(
      contents.map((content) => [
        contentKey(content.contentType, content.contentId),
        content,
      ]),
    )
    const mediaMap = new Map(mediaRows.map((row) => [row.id, row]))
    return rows.map((row) => resolveItem(row, contentMap, mediaMap))
  }

  function toSubsection(
    row: SubsectionRow,
    itemCount: number,
    recentItems: TransparencyItem[],
  ): TransparencySubsection {
    return {
      id: row.id,
      sectionId: row.sectionId,
      name: row.name,
      description: row.description,
      position: row.position,
      itemCount,
      recentItems,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function toSection(
    row: SectionRow,
    itemCount: number,
    recentItems: TransparencyItem[],
    subsections: TransparencySubsection[],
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
      subsections,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function buildSubsections(
    subsectionRows: SubsectionRow[],
    resolved: ResolvedItem[],
  ): TransparencyLandingSubsection[] {
    return subsectionRows.map((row) => {
      const items = sortByNewest(
        resolved
          .filter((entry) => entry.visible && entry.item.subsectionId === row.id)
          .map((entry) => entry.item),
      )
      return {
        ...toSubsection(row, items.length, items.slice(0, 3)),
        items,
      }
    })
  }

  function omitSubsectionItems(
    subsection: TransparencyLandingSubsection,
  ): TransparencySubsection {
    return {
      id: subsection.id,
      sectionId: subsection.sectionId,
      name: subsection.name,
      description: subsection.description,
      position: subsection.position,
      itemCount: subsection.itemCount,
      recentItems: subsection.recentItems,
      createdAt: subsection.createdAt,
      updatedAt: subsection.updatedAt,
    }
  }

  function buildSectionFrom(
    section: SectionRow,
    subsectionRows: SubsectionRow[],
    resolved: ResolvedItem[],
  ): TransparencyLandingSection {
    const subsections = buildSubsections(subsectionRows, resolved)
    const items = sortByNewest(subsections.flatMap((subsection) => subsection.items))
    return {
      ...toSection(section, items.length, items.slice(0, 3), subsections),
      subsections,
    }
  }

  async function buildSections(): Promise<TransparencyLandingSection[]> {
    const [sections, subsectionRows, itemRows] = await Promise.all([
      repository.listSections(),
      repository.listSubsections(),
      repository.listItems(),
    ])
    const resolved = await hydrate(itemRows)
    return sections.map((section) =>
      buildSectionFrom(
        section,
        subsectionRows.filter((subsection) => subsection.sectionId === section.id),
        resolved,
      ),
    )
  }

  async function requireSectionByCode(code: string) {
    const row = await repository.findSectionByCode(code)
    if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la sección.')
    return row
  }

  async function requireSectionById(id: string) {
    const row = await repository.findSectionById(id)
    if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la sección.')
    return row
  }

  async function requireSubsectionById(id: string) {
    const row = await repository.findSubsectionById(id)
    if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la subsección.')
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
    if (query.contentType === 'media') {
      const rows = await repository.listActiveMedia({
        ...(query.q === undefined ? {} : { q: query.q }),
      })
      return {
        items: rows.map((row) => ({
          contentId: row.id,
          contentType: 'media',
          title: mediaTitle(row),
          contentPublishedAt: mediaPublishedAt(row),
          status: row.visibility === 'public' ? 'public' : 'private',
          url: `/api/v1/media/${row.id}`,
          detail: row.kind === 'document' ? 'Documento' : 'Imagen',
        })),
      }
    }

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
          contentType: row.contentType as TransparencyLinkedContentType,
          title: row.title,
          contentPublishedAt: row.publishedAt?.toISOString() ?? null,
          status,
          url: row.url,
          detail: null,
        }
      }),
    }
  }

  async function buildDetail(code: string): Promise<TransparencySectionDetail> {
    const section = await requireSectionByCode(code)
    const subsectionRows = await repository.listSubsections([section.id])
    const itemRows = await repository.listItems(subsectionRows.map((row) => row.id))
    const resolved = await hydrate(itemRows)
    const landingSubsections = buildSubsections(subsectionRows, resolved)
    const subsections = landingSubsections.map(omitSubsectionItems)
    const items = sortByNewest(landingSubsections.flatMap((subsection) => subsection.items))
    return {
      ...toSection(section, items.length, items.slice(0, 3), subsections),
      items,
    }
  }

  return {
    landing: async () => ({ sections: await buildSections() }),
    getSection: buildDetail,
    listSections: async () => {
      const sections = await buildSections()
      return {
        sections: sections.map((section) => ({
          ...section,
          subsections: section.subsections.map(omitSubsectionItems),
        })),
      }
    },
    updateSection: async (id: string, input: UpdateTransparencySectionInput, actor: Actor) => {
      const current = await requireSectionById(id)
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
    createSubsection: async (
      sectionId: string,
      input: CreateTransparencySubsectionInput,
      actor: Actor,
    ) => {
      await requireSectionById(sectionId)
      const position =
        input.position ?? (await repository.maxSubsectionPosition(sectionId)) + 1
      const row = await repository.createSubsection({
        sectionId,
        name: input.name.trim(),
        description: normalizeDescription(input.description),
        position,
      })
      if (row === undefined) {
        throw new AppError('INTERNAL_ERROR', 'No se pudo crear la subsección.')
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'transparency_subsection.created',
        entityType: 'transparency_subsections',
        entityId: row.id,
        after: { sectionId, name: row.name, position: row.position },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toSubsection(row, 0, [])
    },
    updateSubsection: async (
      id: string,
      input: UpdateTransparencySubsectionInput,
      actor: Actor,
    ) => {
      const current = await requireSubsectionById(id)
      const row = await repository.updateSubsection(id, {
        ...(input.name === undefined ? {} : { name: input.name.trim() }),
        ...(input.description === undefined
          ? {}
          : { description: normalizeDescription(input.description) }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la subsección.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'transparency_subsection.updated',
        entityType: 'transparency_subsections',
        entityId: id,
        before: { name: current.name, description: current.description },
        after: { name: row.name, description: row.description },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toSubsection(row, 0, [])
    },
    deleteSubsection: async (id: string, actor: Actor) => {
      const row = await requireSubsectionById(id)
      await repository.deleteSubsection(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'transparency_subsection.deleted',
        entityType: 'transparency_subsections',
        entityId: id,
        before: { name: row.name, sectionId: row.sectionId },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    reorderSubsections: async (
      input: ReorderTransparencySubsectionsInput,
      actor: Actor,
    ) => {
      const ids = input.items.map((item) => item.id)
      const rows = await repository.findSubsectionsByIds(ids)
      if (rows.length !== ids.length) {
        throw new AppError('VALIDATION_ERROR', 'Una o más subsecciones no existen.')
      }
      const sectionIds = new Set(rows.map((row) => row.sectionId))
      if (sectionIds.size > 1) {
        throw new AppError(
          'VALIDATION_ERROR',
          'Las subsecciones reordenadas deben pertenecer a la misma sección.',
        )
      }
      await repository.reorderSubsections(input.items)
      await audit.record({
        actorUserId: actor.userId,
        action: 'transparency_subsection.reordered',
        entityType: 'transparency_subsections',
        after: { items: input.items },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
    searchContents,
    listItems: async (subsectionId?: string) => {
      const rows = await repository.listItems(
        subsectionId === undefined ? undefined : [subsectionId],
      )
      const resolved = await hydrate(rows)
      return { items: resolved.map((entry) => entry.item) }
    },
    createItem: async (input: CreateTransparencyItemInput, actor: Actor) => {
      const subsection = await requireSubsectionById(input.subsectionId)
      if ((await repository.findItemBySubsection(subsection.id)) !== undefined) {
        throw new AppError('CONFLICT', 'La subsección ya tiene un ítem asociado.')
      }
      if (input.contentType === 'link') {
        const row = await repository.createItem({
          subsectionId: subsection.id,
          contentType: 'link',
          contentId: null,
          linkTitle: input.title.trim(),
          linkUrl: input.url.trim(),
          linkSummary: normalizeDescription(input.summary),
          position: 0,
        })
        if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el ítem.')
        await audit.record({
          actorUserId: actor.userId,
          action: 'transparency_item.created',
          entityType: 'transparency_items',
          entityId: row.id,
          after: { subsectionId: row.subsectionId, contentType: row.contentType },
          ipAddress: actor.ipAddress,
          userAgent: actor.userAgent,
          requestId: actor.requestId,
        })
        const [resolved] = await hydrate([row])
        return resolved?.item as TransparencyItem
      }

      if (input.contentType === 'media') {
        const [media] = await repository.findMediaByIds([input.contentId])
        if (media === undefined || media.deletedAt !== null) {
          throw new AppError('VALIDATION_ERROR', 'El medio no existe o está eliminado.')
        }
      } else {
        await requireContent(input.contentType, input.contentId)
      }

      if (
        (await repository.findItem(subsection.id, input.contentType, input.contentId)) !==
        undefined
      ) {
        throw new AppError('CONFLICT', 'El contenido ya está asociado a la subsección.')
      }
      const row = await repository.createItem({
        subsectionId: subsection.id,
        contentType: input.contentType,
        contentId: input.contentId,
        position: 0,
      })
      if (row === undefined) {
        throw new AppError('INTERNAL_ERROR', 'No se pudo asociar el contenido.')
      }
      await audit.record({
        actorUserId: actor.userId,
        action: 'transparency_item.created',
        entityType: 'transparency_items',
        entityId: row.id,
        after: { subsectionId: row.subsectionId, contentType: row.contentType },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      const [resolved] = await hydrate([row])
      return resolved?.item as TransparencyItem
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
