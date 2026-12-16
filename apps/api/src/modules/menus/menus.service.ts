import type {
  CreateMenuInput,
  CreateMenuItemInput,
  Menu,
  MenuItem,
  MenuListQuery,
  PublicMenu,
  ReorderMenuItemsInput,
  UpdateMenuInput,
  UpdateMenuItemInput,
} from '@cpgmae/contracts/content'
import type { AuditService } from '../auth/audit.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createMenusRepository } from './menus.repository.js'

type MenusRepository = ReturnType<typeof createMenusRepository>
type MenuRow = NonNullable<Awaited<ReturnType<MenusRepository['findById']>>>
type MenuItemRow = NonNullable<Awaited<ReturnType<MenusRepository['findItemById']>>>

const BASE_INTERNAL_ROUTES = new Set([
  '/',
  '/noticias',
  '/transparencia',
  '/atencion',
  '/participa',
  '/datos-abiertos',
  '/busqueda',
])

export function createMenusService({
  repository,
  audit,
}: {
  repository: MenusRepository
  audit: AuditService
}) {
  function warningsFor(url: string, target: string): string[] {
    const warnings: string[] = []
    if (/^http:\/\//i.test(url)) {
      warnings.push('El enlace usa HTTP; considera migrarlo a HTTPS.')
    }
    if (target === '_blank') {
      warnings.push('El enlace abre una pestaña nueva; aplica rel="noopener noreferrer".')
    }
    return warnings
  }

  function toItem(row: MenuItemRow): MenuItem {
    return {
      id: row.id,
      menuId: row.menuId,
      parentId: row.parentId,
      label: row.label,
      linkType: row.linkType === 'external' ? 'external' : 'internal',
      url: row.url,
      target: row.target === '_blank' ? '_blank' : '_self',
      position: row.position,
      visible: row.visible,
      warnings: warningsFor(row.url, row.target),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt === null ? null : row.deletedAt.toISOString(),
    }
  }

  function toMenu(row: MenuRow, items: MenuItemRow[]): Menu {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      location: row.location as Menu['location'],
      items: items.filter((item) => item.menuId === row.id).map(toItem),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt === null ? null : row.deletedAt.toISOString(),
    }
  }

  async function hydrate(rows: MenuRow[], includeDeletedItems = false): Promise<Menu[]> {
    const items = await repository.itemsFor(
      rows.map((row) => row.id),
      includeDeletedItems,
    )
    return rows.map((row) => toMenu(row, items))
  }

  async function hydrateOne(row: MenuRow, includeDeletedItems = false): Promise<Menu> {
    const [menu] = await hydrate([row], includeDeletedItems)
    if (menu === undefined) throw new AppError('NOT_FOUND', 'No se encontró el menú.')
    return menu
  }

  function buildTree(items: MenuItem[]): PublicMenu['tree'] {
    const nodes = new Map<string, PublicMenu['tree'][number]>()
    for (const item of items.filter((entry) => entry.visible)) {
      nodes.set(item.id, { ...item, children: [] })
    }
    const roots: PublicMenu['tree'] = []
    for (const item of items.filter((entry) => entry.visible)) {
      const node = nodes.get(item.id)
      if (node === undefined) continue
      if (item.parentId === null) {
        roots.push(node)
        continue
      }
      const parent = nodes.get(item.parentId)
      if (parent !== undefined) parent.children.push(node)
    }
    return roots
  }

  async function assertSlug(slug: string, exceptId?: string) {
    if (await repository.slugExists(slug, exceptId)) {
      throw new AppError('CONFLICT', 'El slug del menú ya existe.')
    }
  }

  async function assertLink(linkType: string, url: string) {
    if (linkType === 'internal') {
      if (!url.startsWith('/') || url.startsWith('//')) {
        throw new AppError('VALIDATION_ERROR', 'El enlace interno debe ser una ruta del sitio.')
      }
      const knownBaseRoute = BASE_INTERNAL_ROUTES.has(url)
      if (!knownBaseRoute && !(await repository.isRegisteredUrl(url))) {
        throw new AppError(
          'VALIDATION_ERROR',
          'El enlace interno no existe en el registro de URLs.',
        )
      }
      return
    }

    if (linkType !== 'external') {
      throw new AppError('VALIDATION_ERROR', 'El tipo de enlace no es válido.')
    }

    try {
      const parsed = new URL(url)
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('protocolo no permitido')
      }
    } catch {
      throw new AppError('VALIDATION_ERROR', 'El enlace externo debe usar HTTP o HTTPS.')
    }
  }

  async function assertParent(menuId: string, parentId: string | null | undefined) {
    if (parentId === undefined || parentId === null) return
    const parent = await repository.findItemById(parentId)
    if (parent === undefined || parent.deletedAt !== null || parent.menuId !== menuId) {
      throw new AppError('VALIDATION_ERROR', 'El padre debe pertenecer al mismo menú.')
    }
  }

  async function assertNoCycle(menuId: string, itemId: string, parentId: string | null) {
    let current = parentId
    const visited = new Set<string>()
    while (current !== null) {
      if (current === itemId) {
        throw new AppError('CONFLICT', 'El ítem de menú generaría un ciclo.')
      }
      if (visited.has(current)) {
        throw new AppError('CONFLICT', 'El menú contiene un ciclo.')
      }
      visited.add(current)
      const parent = await repository.findItemById(current)
      if (parent === undefined || parent.menuId !== menuId) {
        throw new AppError('VALIDATION_ERROR', 'El padre debe pertenecer al mismo menú.')
      }
      current = parent.parentId
    }
  }

  function auditData(actor: Actor, action: string, menuId: string, after: Record<string, unknown>) {
    return {
      actorUserId: actor.userId,
      action,
      entityType: 'menus',
      entityId: menuId,
      after,
      ipAddress: actor.ipAddress,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    }
  }

  return {
    list: async (query: MenuListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        location: query.location,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: await hydrate(rows), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el menú.')
      return hydrateOne(row, true)
    },
    getPublicByLocation: async (location: string): Promise<PublicMenu> => {
      const row = await repository.findByLocation(location)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el menú.')
      const menu = await hydrateOne(row)
      return { ...menu, tree: buildTree(menu.items) }
    },
    create: async (input: CreateMenuInput, actor: Actor) => {
      await assertSlug(input.slug)
      const row = await repository.create(input)
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el menú.')
      await audit.record(auditData(actor, 'menu.created', row.id, { name: row.name }))
      return hydrateOne(row)
    },
    update: async (id: string, input: UpdateMenuInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró el menú.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'El menú está eliminado.')
      }
      if (input.slug !== undefined && input.slug !== current.slug) {
        await assertSlug(input.slug, id)
      }
      const row = await repository.update(id, input)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el menú.')
      await audit.record(auditData(actor, 'menu.updated', id, { name: row.name }))
      return hydrateOne(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el menú.')
      if ((await repository.countItems(id)) > 0) {
        throw new AppError('CONFLICT', 'Elimina los ítems del menú antes de borrarlo.')
      }
      await repository.softDelete(id)
      await audit.record(auditData(actor, 'menu.deleted', id, { deleted: true }))
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el menú.')
      if (row.deletedAt === null) return hydrateOne(row, true)
      if (await repository.slugExists(row.slug, id)) {
        throw new AppError('CONFLICT', 'El slug del menú fue reasignado.')
      }
      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró el menú.')
      await audit.record(auditData(actor, 'menu.restored', id, { deleted: false }))
      return hydrateOne(restored, true)
    },
    createItem: async (menuId: string, input: CreateMenuItemInput, actor: Actor) => {
      const menu = await repository.findById(menuId)
      if (menu === undefined || menu.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró el menú.')
      }
      await assertLink(input.linkType, input.url)
      await assertParent(menuId, input.parentId)
      const row = await repository.createItem({
        menuId,
        parentId: input.parentId ?? null,
        label: input.label,
        linkType: input.linkType,
        url: input.url,
        target: input.target,
        position: input.position,
        visible: input.visible,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el ítem.')
      await audit.record(auditData(actor, 'menu.item_created', menuId, { itemId: row.id }))
      return toItem(row)
    },
    updateItem: async (
      menuId: string,
      itemId: string,
      input: UpdateMenuItemInput,
      actor: Actor,
    ) => {
      const item = await repository.findItemById(itemId)
      if (item === undefined || item.deletedAt !== null || item.menuId !== menuId) {
        throw new AppError('NOT_FOUND', 'No se encontró el ítem de menú.')
      }
      const nextLinkType = input.linkType ?? item.linkType
      const nextUrl = input.url ?? item.url
      if (input.linkType !== undefined || input.url !== undefined) {
        await assertLink(nextLinkType, nextUrl)
      }
      if (input.parentId !== undefined) {
        if (input.parentId === itemId) {
          throw new AppError('CONFLICT', 'El ítem no puede ser su propio padre.')
        }
        await assertParent(menuId, input.parentId)
        await assertNoCycle(menuId, itemId, input.parentId)
      }
      const row = await repository.updateItem(itemId, input)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el ítem de menú.')
      await audit.record(auditData(actor, 'menu.item_updated', menuId, { itemId }))
      return toItem(row)
    },
    deleteItem: async (menuId: string, itemId: string, actor: Actor) => {
      const item = await repository.findItemById(itemId)
      if (item === undefined || item.menuId !== menuId) {
        throw new AppError('NOT_FOUND', 'No se encontró el ítem de menú.')
      }
      if ((await repository.countChildren(itemId)) > 0) {
        throw new AppError('CONFLICT', 'Elimina los ítems hijos antes de borrar el padre.')
      }
      await repository.softDeleteItem(itemId)
      await audit.record(auditData(actor, 'menu.item_deleted', menuId, { itemId }))
    },
    restoreItem: async (menuId: string, itemId: string, actor: Actor) => {
      const item = await repository.findItemById(itemId)
      if (item === undefined || item.menuId !== menuId) {
        throw new AppError('NOT_FOUND', 'No se encontró el ítem de menú.')
      }
      if (item.deletedAt === null) return toItem(item)

      const restored = await repository.restoreItem(itemId)
      if (restored === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el ítem de menú.')
      }

      const parent =
        restored.parentId === null ? null : await repository.findItemById(restored.parentId)
      const finalRow =
        parent !== null && parent !== undefined && parent.deletedAt === null
          ? restored
          : ((await repository.updateItem(itemId, { parentId: null })) ?? restored)

      await audit.record(auditData(actor, 'menu.item_restored', menuId, { itemId }))
      return toItem(finalRow)
    },
    reorderItems: async (menuId: string, input: ReorderMenuItemsInput, actor: Actor) => {
      const menu = await repository.findById(menuId)
      if (menu === undefined || menu.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró el menú.')
      }
      const current = await repository.itemsFor([menuId])
      const byId = new Map(current.map((item) => [item.id, item]))
      if (new Set(input.items.map((item) => item.id)).size !== input.items.length) {
        throw new AppError('VALIDATION_ERROR', 'No se pueden repetir ítems en el orden.')
      }

      const nextParents = new Map<string, string | null>()
      for (const item of current) nextParents.set(item.id, item.parentId)
      for (const entry of input.items) {
        const item = byId.get(entry.id)
        if (item === undefined) {
          throw new AppError('VALIDATION_ERROR', 'Un ítem no pertenece al menú.')
        }
        if (entry.parentId !== undefined) {
          await assertParent(menuId, entry.parentId)
          nextParents.set(entry.id, entry.parentId)
        }
      }

      for (const itemId of nextParents.keys()) {
        const visited = new Set<string>()
        let currentId: string | null = itemId
        while (currentId !== null) {
          if (visited.has(currentId)) {
            throw new AppError('CONFLICT', 'El orden genera un ciclo en el menú.')
          }
          visited.add(currentId)
          currentId = nextParents.get(currentId) ?? null
        }
      }

      await repository.reorder(input.items)
      await audit.record(auditData(actor, 'menu.items_reordered', menuId, { items: input.items }))
      const menuRow = await repository.findById(menuId)
      if (menuRow === undefined) throw new AppError('NOT_FOUND', 'No se encontró el menú.')
      return hydrateOne(menuRow)
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el menú.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      if ((await repository.countItems(id)) > 0) {
        throw new AppError(
          'CONFLICT',
          'Elimina los ítems activos del menú antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id)
      await audit.record(auditData(actor, 'menu.purged', id, { purged: true }))
    },
  }
}

export type MenusService = ReturnType<typeof createMenusService>
