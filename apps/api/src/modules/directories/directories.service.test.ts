/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import { createDirectoriesService } from './directories.service.js'

const ENTRY_ID = '123e4567-e89b-42d3-a456-426614174000'
const SECOND_ID = '223e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '423e4567-e89b-42d3-a456-426614174000' }

function entryRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ENTRY_ID,
    dependency: 'Secretaría General',
    name: 'Ana Pérez',
    address: 'Calle 1 # 2-3',
    phone: '5550101',
    email: 'ana@example.test',
    position: 0,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function setup() {
  let row: Record<string, unknown> = entryRow()
  const repository = {
    list: vi.fn(async () => ({ rows: [row], total: 1 })),
    findById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => row),
    maxPosition: vi.fn(async () => 2),
    create: vi.fn(async (values: Record<string, unknown>) => {
      row = entryRow(values)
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
    reorder: vi.fn(async () => undefined),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createDirectoriesService({ repository: repository as never, audit })
  return { service, repository, audit }
}

describe('servicio de directorio institucional', () => {
  it('crea un registro con posición automática y normaliza la dirección', async () => {
    const { service, audit } = setup()
    const entry = await service.create(
      {
        dependency: 'Secretaría General',
        name: 'Ana Pérez',
        address: '   ',
        phone: '5550101',
        email: 'ana@example.test',
      },
      actor,
    )
    expect(entry.address).toBeNull()
    expect(entry.position).toBe(3)
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'directory_entry.created' }),
    )
  })

  it('respeta una posición explícita', async () => {
    const { service } = setup()
    const entry = await service.create(
      {
        dependency: 'Secretaría General',
        name: 'Ana Pérez',
        phone: '5550101',
        email: 'ana@example.test',
        position: 9,
      },
      actor,
    )
    expect(entry.position).toBe(9)
  })

  it('actualiza registros activos y rechaza retirados', async () => {
    const { service, repository, audit } = setup()
    await expect(service.update(ENTRY_ID, { name: 'Nueva' }, actor)).resolves.toMatchObject({
      name: 'Nueva',
    })
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'directory_entry.updated' }),
    )
    repository.findById.mockResolvedValueOnce(entryRow({ deletedAt: new Date() }))
    await expect(service.update(ENTRY_ID, { name: 'X' }, actor)).rejects.toThrow('retirado')
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.getById(ENTRY_ID)).rejects.toThrow('No se encontró')
  })

  it('lista registros públicos y administrativos', async () => {
    const { service } = setup()
    expect((await service.listPublic({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    expect(
      (await service.listAdmin({ page: 1, pageSize: 20, includeDeleted: true })).items,
    ).toHaveLength(1)
  })

  it('retira y restaura registros', async () => {
    const { service, repository, audit } = setup()
    await expect(service.delete(ENTRY_ID, actor)).resolves.toBeUndefined()
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'directory_entry.deleted' }),
    )
    await expect(service.restore(ENTRY_ID, actor)).resolves.toMatchObject({ deletedAt: null })
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'directory_entry.restored' }),
    )
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.delete(ENTRY_ID, actor)).rejects.toThrow('No se encontró')
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.restore(ENTRY_ID, actor)).rejects.toThrow('No se encontró')
  })

  it('restaura sin cambios cuando el registro ya está activo', async () => {
    const { service, repository } = setup()
    const entry = await service.restore(ENTRY_ID, actor)
    expect(entry.deletedAt).toBeNull()
    expect(repository.restore).not.toHaveBeenCalled()
  })

  it('reordena registros activos y rechaza inválidos', async () => {
    const { service, repository, audit } = setup()
    await service.reorder({ items: [{ id: ENTRY_ID, position: 1 }] }, actor)
    expect(repository.reorder).toHaveBeenCalledWith([{ id: ENTRY_ID, position: 1 }])
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'directory_entry.reordered' }),
    )

    await expect(
      service.reorder(
        {
          items: [
            { id: ENTRY_ID, position: 0 },
            { id: ENTRY_ID, position: 1 },
          ],
        },
        actor,
      ),
    ).rejects.toThrow('repetir')

    repository.findById.mockResolvedValueOnce(entryRow({ deletedAt: new Date() }))
    await expect(
      service.reorder({ items: [{ id: ENTRY_ID, position: 0 }] }, actor),
    ).rejects.toThrow('retirado')

    repository.findById.mockResolvedValueOnce(undefined)
    await expect(
      service.reorder({ items: [{ id: SECOND_ID, position: 0 }] }, actor),
    ).rejects.toThrow('No se encontró')
  })
})
