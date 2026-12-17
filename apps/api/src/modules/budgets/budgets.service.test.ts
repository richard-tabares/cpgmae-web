/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import { createBudgetsService } from './budgets.service.js'

const ID = '123e4567-e89b-42d3-a456-426614174000'
const ITEM_ID = '223e4567-e89b-42d3-a456-426614174000'
const ITEM_ID_2 = '323e4567-e89b-42d3-a456-426614174000'
const MEDIA_ID = '523e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '423e4567-e89b-42d3-a456-426614174000' }

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: ID,
    year: 2026,
    approvedTotal: null,
    executedTotal: null,
    notes: null,
    mediaId: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function item(overrides: Record<string, unknown> = {}) {
  return {
    id: ITEM_ID,
    budgetId: ID,
    code: '1.1',
    name: 'Rubro',
    category: 'gasto',
    assignedAmount: '100.00',
    executedAmount: '50.00',
    position: 0,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function setup() {
  let current: Record<string, unknown> | undefined = row()
  let items: Record<string, unknown>[] = []
  const repository = {
    list: vi.fn(async () => ({ rows: [current], total: 1 })),
    findById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => current),
    findByYear: vi.fn(async (): Promise<Record<string, unknown> | undefined> => current),
    yearExists: vi.fn(async () => false),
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
        current = { ...row(), ...current, ...patch }
        return current
      },
    ),
    updateTotals: vi.fn(
      async (_id: string, approvedTotal: string | null, executedTotal: string | null) => {
        current = { ...current, approvedTotal, executedTotal }
        return current
      },
    ),
    softDelete: vi.fn(async () => undefined),
    restore: vi.fn(async () => {
      current = { ...current, deletedAt: null }
      return current
    }),
    createRedirect: vi.fn(async () => undefined),
    itemsFor: vi.fn(async () => items),
    findItemById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => items[0]),
    itemCodeExists: vi.fn(async () => false),
    maxPosition: vi.fn(async () => items.length - 1),
    createItem: vi.fn(
      async (values: Record<string, unknown>): Promise<Record<string, unknown> | undefined> => {
        const created = item(values)
        items.push(created)
        return created
      },
    ),
    updateItem: vi.fn(
      async (
        _id: string,
        patch: Record<string, unknown>,
      ): Promise<Record<string, unknown> | undefined> => {
        items[0] = { ...items[0], ...patch }
        return items[0]
      },
    ),
    softDeleteItem: vi.fn(async (id: string) => {
      items = items.filter((value) => value.id !== id)
      return items[0]
    }),
  }
  const mediaService = {
    findById: vi.fn(async () => ({ id: MEDIA_ID, kind: 'document' })),
    setVisibility: vi.fn(async () => undefined),
  }
  const service = createBudgetsService({
    repository: repository as never,
    mediaService: mediaService as never,
    audit: { record: vi.fn(async () => undefined) },
  })
  return {
    service,
    repository,
    mediaService,
    setCurrent: (value: Record<string, unknown> | undefined) => (current = value),
    setItems: (value: Record<string, unknown>[]) => (items = value),
    getItems: () => items,
  }
}

describe('servicio de presupuestos', () => {
  it('crea, lista y consulta presupuestos', async () => {
    const { service } = setup()
    await expect(service.create({ year: 2026 }, actor)).resolves.toMatchObject({
      url: '/presupuesto/2026',
      approvedTotal: null,
      items: [],
    })
    await expect(
      service.create({ year: 2027, approvedTotal: '0.00', executedTotal: '0.00' }, actor),
    ).resolves.toMatchObject({ year: 2027 })
    expect((await service.listAdmin({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    expect((await service.listPublic({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    await expect(service.getById(ID)).resolves.toMatchObject({ id: ID })
    await expect(service.getByYear(2026)).resolves.toMatchObject({ id: ID })
  })

  it('asocia y publica el documento del presupuesto', async () => {
    const { service, mediaService } = setup()
    await expect(service.create({ year: 2026, mediaId: MEDIA_ID }, actor)).resolves.toMatchObject({
      mediaId: MEDIA_ID,
    })
    expect(mediaService.setVisibility).toHaveBeenCalledWith(MEDIA_ID, 'public')
    mediaService.findById.mockResolvedValueOnce({ id: MEDIA_ID, kind: 'image' })
    await expect(service.create({ year: 2026, mediaId: MEDIA_ID }, actor)).rejects.toThrow(
      'documento',
    )
    mediaService.findById.mockResolvedValueOnce(undefined as never)
    await expect(service.update(ID, { mediaId: MEDIA_ID }, actor)).rejects.toThrow('documento')
  })

  it('valida año, URL, totales y fallos internos', async () => {
    const { service, repository } = setup()
    repository.yearExists.mockResolvedValueOnce(true)
    await expect(service.create({ year: 2026 }, actor)).rejects.toThrow('año')
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.create({ year: 2026 }, actor)).rejects.toThrow('reservada')
    await expect(service.create({ year: 2026, approvedTotal: '1.00' }, actor)).rejects.toThrow(
      'no coincide',
    )
    await expect(service.create({ year: 2026, executedTotal: '1.00' }, actor)).rejects.toThrow(
      'no coincide',
    )
    repository.create.mockResolvedValueOnce(undefined)
    await expect(service.create({ year: 2026 }, actor)).rejects.toThrow('No se pudo')
  })

  it('gestiona rubros y recalcula totales', async () => {
    const { service, repository, setItems } = setup()
    await expect(
      service.addItem(
        ID,
        {
          code: '1.1',
          name: 'Rubro',
          category: 'gasto',
          assignedAmount: '100.00',
          executedAmount: '50.00',
        },
        actor,
      ),
    ).resolves.toMatchObject({ code: '1.1' })
    repository.itemCodeExists.mockResolvedValueOnce(true)
    await expect(
      service.addItem(ID, { code: '1.1', name: 'Duplicado', category: 'gasto' }, actor),
    ).rejects.toThrow('código')
    repository.createItem.mockResolvedValueOnce(undefined)
    await expect(
      service.addItem(ID, { code: '2.2', name: 'Otro', category: 'ingreso' }, actor),
    ).rejects.toThrow('No se pudo')

    setItems([
      item(),
      item({
        id: ITEM_ID_2,
        code: '2.2',
        assignedAmount: '200.00',
        executedAmount: '100.00',
        position: 1,
      }),
    ])
    await expect(
      service.updateItem(ID, ITEM_ID, { assignedAmount: '300.00' }, actor),
    ).resolves.toMatchObject({ assignedAmount: '300.00' })
    repository.updateItem.mockResolvedValueOnce(undefined)
    await expect(service.updateItem(ID, ITEM_ID, { name: 'X' }, actor)).rejects.toThrow(
      'No se encontró',
    )
    await expect(service.removeItem(ID, ITEM_ID, actor)).resolves.toBeUndefined()
  })

  it('valida rubros inexistentes o de otro presupuesto', async () => {
    const { service, repository } = setup()
    repository.findItemById.mockResolvedValueOnce(undefined)
    await expect(service.updateItem(ID, ITEM_ID, { name: 'X' }, actor)).rejects.toThrow(
      'No se encontró',
    )
    repository.findItemById.mockResolvedValueOnce(item({ budgetId: 'other' }))
    await expect(service.removeItem(ID, ITEM_ID, actor)).rejects.toThrow('No se encontró')
    repository.findItemById.mockResolvedValueOnce(item({ deletedAt: new Date() }))
    await expect(service.updateItem(ID, ITEM_ID, { name: 'X' }, actor)).rejects.toThrow(
      'No se encontró',
    )
  })

  it('actualiza presupuesto con totales coherentes y redirección', async () => {
    const { service, repository, setItems } = setup()
    setItems([item()])
    await expect(
      service.update(ID, { approvedTotal: '100.00', executedTotal: '50.00' }, actor),
    ).resolves.toMatchObject({ approvedTotal: '100.00', executedTotal: '50.00' })
    await expect(service.update(ID, { approvedTotal: '1.00' }, actor)).rejects.toThrow(
      'no coincide',
    )
    await expect(service.update(ID, { executedTotal: '1.00' }, actor)).rejects.toThrow(
      'no coincide',
    )
    await expect(service.update(ID, { year: 2027 }, actor)).resolves.toMatchObject({ year: 2027 })
    expect(repository.createRedirect).toHaveBeenCalledWith('/presupuesto/2026', '/presupuesto/2027')
    repository.yearExists.mockResolvedValueOnce(true)
    await expect(service.update(ID, { year: 2028 }, actor)).rejects.toThrow('año')
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.update(ID, { year: 2029 }, actor)).rejects.toThrow('reservada')
    repository.update.mockResolvedValueOnce(undefined)
    await expect(service.update(ID, { notes: 'X' }, actor)).rejects.toThrow('No se encontró')
  })

  it('elimina y restaura con validaciones de año y URL', async () => {
    const { service, repository, setCurrent } = setup()
    await expect(service.delete(ID, actor)).resolves.toBeUndefined()
    setCurrent(row({ deletedAt: new Date() }))
    await expect(service.restore(ID, actor)).resolves.toMatchObject({ id: ID })
    setCurrent(row({ deletedAt: new Date() }))
    repository.yearExists.mockResolvedValueOnce(true)
    await expect(service.restore(ID, actor)).rejects.toThrow('reemplazado')
    setCurrent(row({ deletedAt: new Date() }))
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.restore(ID, actor)).rejects.toThrow('reasignada')
    setCurrent(row({ deletedAt: new Date() }))
    await expect(service.restore(ID, actor)).resolves.toMatchObject({ id: ID })
    setCurrent(undefined)
    await expect(service.restore(ID, actor)).rejects.toThrow('No se encontró')
    await expect(service.delete(ID, actor)).rejects.toThrow('No se encontró')
  })

  it('consulta presupuestos inexistentes', async () => {
    const { service, repository } = setup()
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.getById(ID)).rejects.toThrow('No se encontró')
    repository.findByYear.mockResolvedValueOnce(undefined)
    await expect(service.getByYear(2026)).rejects.toThrow('No se encontró')
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(
      service.addItem(ID, { code: '1', name: 'X', category: 'gasto' }, actor),
    ).rejects.toThrow('No se encontró')
  })
})
