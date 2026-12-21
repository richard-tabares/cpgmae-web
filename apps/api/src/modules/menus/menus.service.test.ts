/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import { createMenusService } from './menus.service.js'

const MENU_ID = '123e4567-e89b-42d3-a456-426614174000'
const PARENT_ID = '223e4567-e89b-42d3-a456-426614174000'
const CHILD_ID = '323e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '423e4567-e89b-42d3-a456-426614174000' }

function menuRow(overrides: Record<string, unknown> = {}) {
  return {
    id: MENU_ID,
    name: 'Principal',
    slug: 'principal',
    location: 'header',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function itemRow(overrides: Record<string, unknown> = {}) {
  return {
    id: PARENT_ID,
    menuId: MENU_ID,
    parentId: null,
    label: 'Inicio',
    linkType: 'internal',
    url: '/',
    target: '_self',
    position: 0,
    visible: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function setup() {
  let menu: Record<string, unknown> = menuRow()
  const items: Record<string, unknown>[] = [itemRow()]
  const repository = {
    list: vi.fn(async () => ({ rows: [menu], total: 1 })),
    findById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => menu),
    findByLocation: vi.fn(async () => menu),
    create: vi.fn(async (values: Record<string, unknown>) => {
      menu = menuRow(values)
      return menu
    }),
    update: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      menu = { ...menu, ...patch }
      return menu
    }),
    softDelete: vi.fn(async () => {
      menu = { ...menu, deletedAt: new Date() }
      return menu
    }),
    restore: vi.fn(async () => {
      menu = { ...menu, deletedAt: null }
      return menu
    }),
    hardDelete: vi.fn(async () => menu),
    slugExists: vi.fn(async () => false),
    itemsFor: vi.fn(async () => items),
    findItemById: vi.fn(async (id: string): Promise<Record<string, unknown> | undefined> =>
      items.find((item) => item.id === id),
    ),
    createItem: vi.fn(async (values: Record<string, unknown>) => {
      const row = itemRow(values)
      items.push(row)
      return row
    }),
    updateItem: vi.fn(async (id: string, patch: Record<string, unknown>) => {
      const index = items.findIndex((item) => item.id === id)
      items[index] = { ...(items[index] ?? {}), ...patch }
      return items[index]
    }),
    softDeleteItem: vi.fn(async (id: string) => {
      const index = items.findIndex((item) => item.id === id)
      items[index] = { ...(items[index] ?? {}), deletedAt: new Date() }
      return items[index]
    }),
    restoreItem: vi.fn(async (id: string) => {
      const index = items.findIndex((item) => item.id === id)
      items[index] = { ...(items[index] ?? {}), deletedAt: null }
      return items[index]
    }),
    countItems: vi.fn(async () => items.filter((item) => item.deletedAt === null).length),
    countChildren: vi.fn(async () => 0),
    isRegisteredUrl: vi.fn(async () => false),
    reorder: vi.fn(async () => undefined),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createMenusService({ repository: repository as never, audit })
  return { service, repository, audit, items }
}

describe('servicio de menús', () => {
  it('crea menús, valida slug y rechaza eliminarlos con ítems', async () => {
    const { service, repository } = setup()
    await expect(
      service.create({ name: 'Pie', slug: 'pie', location: 'footer' }, actor),
    ).resolves.toMatchObject({ slug: 'pie' })
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(
      service.create({ name: 'Pie', slug: 'pie', location: 'footer' }, actor),
    ).rejects.toThrow('slug')
    await expect(service.delete(MENU_ID, actor)).rejects.toThrow('ítems')
    repository.countItems.mockResolvedValueOnce(0)
    await expect(service.delete(MENU_ID, actor)).resolves.toBeUndefined()
  })

  it('construye el árbol público solo con ítems visibles', async () => {
    const { service, items } = setup()
    items.push(itemRow({ id: CHILD_ID, parentId: PARENT_ID, label: 'Hijo' }))
    items.push(
      itemRow({ id: '423e4567-e89b-42d3-a456-426614174001', label: 'Oculto', visible: false }),
    )
    const menu = await service.getPublicByLocation('header')
    expect(menu.tree).toHaveLength(1)
    expect(menu.tree[0]?.children).toHaveLength(1)
  })

  it('valida enlaces internos y externos con advertencias', async () => {
    const { service, repository } = setup()
    await expect(
      service.createItem(
        MENU_ID,
        {
          label: 'Inexistente',
          linkType: 'internal',
          url: '/no-existe',
          target: '_self',
          position: 0,
          visible: true,
        },
        actor,
      ),
    ).rejects.toThrow('registro')
    await expect(
      service.createItem(
        MENU_ID,
        {
          label: 'Malo',
          linkType: 'external',
          url: 'ftp://example.test',
          target: '_self',
          position: 0,
          visible: true,
        },
        actor,
      ),
    ).rejects.toThrow('HTTP')
    repository.isRegisteredUrl.mockResolvedValueOnce(true)
    const item = await service.createItem(
      MENU_ID,
      {
        label: 'Externo',
        linkType: 'external',
        url: 'http://example.test',
        target: '_blank',
        position: 0,
        visible: true,
      },
      actor,
    )
    expect(item.warnings).toHaveLength(2)

    repository.isRegisteredUrl.mockReset()
    repository.isRegisteredUrl.mockResolvedValue(false)

    for (const url of ['/atencion-y-servicios', '/planes-y-proyectos', '/buscar', '/politicas/privacidad']) {
      await expect(
        service.createItem(
          MENU_ID,
          {
            label: url,
            linkType: 'internal',
            url,
            target: '_self',
            position: 0,
            visible: true,
          },
          actor,
        ),
      ).resolves.toMatchObject({ url })
    }

    for (const url of ['/atencion', '/busqueda']) {
      await expect(
        service.createItem(
          MENU_ID,
          {
            label: url,
            linkType: 'internal',
            url,
            target: '_self',
            position: 0,
            visible: true,
          },
          actor,
        ),
      ).rejects.toThrow('registro')
    }
  })

  it('valida padre del mismo menú y evita ciclos', async () => {
    const { service, items } = setup()
    items.push(itemRow({ id: CHILD_ID, parentId: PARENT_ID, label: 'Hijo' }))
    await expect(
      service.createItem(
        MENU_ID,
        {
          label: 'Huérfano',
          linkType: 'internal',
          url: '/',
          target: '_self',
          position: 0,
          visible: true,
          parentId: CHILD_ID,
        },
        actor,
      ),
    ).resolves.toMatchObject({ parentId: CHILD_ID })
    await expect(
      service.updateItem(MENU_ID, PARENT_ID, { parentId: CHILD_ID }, actor),
    ).rejects.toThrow('ciclo')
    await expect(
      service.updateItem(MENU_ID, PARENT_ID, { parentId: PARENT_ID }, actor),
    ).rejects.toThrow('propio padre')
  })

  it('reordena y detecta ciclos en el orden', async () => {
    const { service, repository, items } = setup()
    items.push(itemRow({ id: CHILD_ID, parentId: PARENT_ID }))
    repository.itemsFor.mockResolvedValueOnce([
      itemRow(),
      itemRow({ id: CHILD_ID, parentId: PARENT_ID }),
    ])
    await expect(
      service.reorderItems(
        MENU_ID,
        { items: [{ id: PARENT_ID, parentId: CHILD_ID, position: 0 }] },
        actor,
      ),
    ).rejects.toThrow('ciclo')
    await expect(
      service.reorderItems(MENU_ID, { items: [{ id: PARENT_ID, position: 1 }] }, actor),
    ).resolves.toMatchObject({ id: MENU_ID })
  })

  it('cubre errores de detalle, actualización y eliminación de ítems', async () => {
    const { service, repository } = setup()
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.getById('00000000-0000-4000-8000-000000000000')).rejects.toThrow(
      'No se encontró',
    )
    repository.findById.mockResolvedValueOnce(menuRow({ deletedAt: new Date() }))
    await expect(service.update(MENU_ID, { name: 'X' }, actor)).rejects.toThrow('eliminado')
    repository.findItemById.mockResolvedValueOnce(undefined)
    await expect(
      service.deleteItem(MENU_ID, '00000000-0000-4000-8000-000000000000', actor),
    ).rejects.toThrow('No se encontró')
    repository.countChildren.mockResolvedValueOnce(1)
    await expect(service.deleteItem(MENU_ID, PARENT_ID, actor)).rejects.toThrow('hijos')
    await expect(service.deleteItem(MENU_ID, PARENT_ID, actor)).resolves.toBeUndefined()
    repository.findItemById.mockResolvedValueOnce(
      itemRow({ menuId: '00000000-0000-4000-8000-000000000000' }),
    )
    await expect(service.updateItem(MENU_ID, PARENT_ID, { label: 'X' }, actor)).rejects.toThrow(
      'No se encontró',
    )
  })
})

describe('servicio de menús — ramas adicionales', () => {
  it('valida padre de otro menú y conserva enlaces externos seguros', async () => {
    const { service, items } = setup()
    items.push(
      itemRow({
        id: CHILD_ID,
        menuId: '523e4567-e89b-42d3-a456-426614174000',
        label: 'Ajeno',
      }),
    )
    await expect(
      service.createItem(
        MENU_ID,
        {
          label: 'Inválido',
          linkType: 'internal',
          url: '/',
          target: '_self',
          position: 0,
          visible: true,
          parentId: CHILD_ID,
        },
        actor,
      ),
    ).rejects.toThrow('mismo menú')
    const item = await service.createItem(
      MENU_ID,
      {
        label: 'Seguro',
        linkType: 'external',
        url: 'https://example.test',
        target: '_self',
        position: 1,
        visible: true,
      },
      actor,
    )
    expect(item.warnings).toEqual([])
  })

  it('actualiza enlaces, desasigna padres y detecta slugs duplicados', async () => {
    const { service, repository } = setup()
    await expect(
      service.updateItem(
        MENU_ID,
        PARENT_ID,
        { linkType: 'external', url: 'https://example.test', parentId: null },
        actor,
      ),
    ).resolves.toMatchObject({ parentId: null })
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.update(MENU_ID, { slug: 'otro' }, actor)).rejects.toThrow('slug')
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.getById(MENU_ID)).rejects.toThrow('No se encontró')
  })

  it('rechaza reordenamientos duplicados, ajenos y padres inválidos', async () => {
    const { service, repository } = setup()
    await expect(
      service.reorderItems(
        MENU_ID,
        {
          items: [
            { id: PARENT_ID, position: 0 },
            { id: PARENT_ID, position: 1 },
          ],
        },
        actor,
      ),
    ).rejects.toThrow('repetir')
    await expect(
      service.reorderItems(
        MENU_ID,
        { items: [{ id: '00000000-0000-4000-8000-000000000000', position: 0 }] },
        actor,
      ),
    ).rejects.toThrow('no pertenece')
    await expect(
      service.reorderItems(
        MENU_ID,
        { items: [{ id: PARENT_ID, parentId: CHILD_ID, position: 0 }] },
        actor,
      ),
    ).rejects.toThrow('mismo menú')
    repository.itemsFor.mockResolvedValueOnce([])
    await expect(
      service.reorderItems(MENU_ID, { items: [{ id: PARENT_ID, position: 0 }] }, actor),
    ).rejects.toThrow('no pertenece')
  })

  it('oculta subárboles cuyo padre no es visible', async () => {
    const { service, items } = setup()
    items[0] = itemRow({ visible: false })
    items.push(itemRow({ id: CHILD_ID, parentId: PARENT_ID, label: 'Hijo visible' }))
    const menu = await service.getPublicByLocation('header')
    expect(menu.tree).toEqual([])
  })

  it('restaura menús e ítems eliminados', async () => {
    const { service, repository, items, audit } = setup()
    repository.findById.mockResolvedValueOnce(menuRow({ deletedAt: new Date() }))

    const menu = await service.restore(MENU_ID, actor)
    expect(menu.deletedAt).toBeNull()

    items[0] = itemRow({ deletedAt: new Date() })
    const item = await service.restoreItem(MENU_ID, PARENT_ID, actor)
    expect(item.deletedAt).toBeNull()

    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'menu.restored' }),
    )
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'menu.item_restored' }),
    )
  })

describe('servicio de menús — eliminación definitiva', () => {
  it('purga un menú retirado sin ítems activos', async () => {
    const { service, repository } = setup()
    repository.findById.mockResolvedValueOnce(menuRow({ deletedAt: new Date() }))
    repository.countItems.mockResolvedValueOnce(0)
    await expect(service.permanentDelete(MENU_ID, actor)).resolves.toBeUndefined()
    expect(repository.hardDelete).toHaveBeenCalledWith(MENU_ID)
  })
})

})
