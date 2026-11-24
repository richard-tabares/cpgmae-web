/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import { createRedirectsService } from './redirects.service.js'

const REDIRECT_ID = '123e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '423e4567-e89b-42d3-a456-426614174000' }

function redirectRow(overrides: Record<string, unknown> = {}) {
  return {
    id: REDIRECT_ID,
    fromPath: '/inicio',
    toPath: '/',
    statusCode: 301,
    reason: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function setup() {
  let row: Record<string, unknown> = redirectRow()
  const repository = {
    list: vi.fn(async () => ({ rows: [row], total: 1 })),
    findById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => row),
    findActiveByFromPath: vi.fn(async (path: string) =>
      path === '/b' ? redirectRow({ fromPath: '/b', toPath: '/a' }) : undefined,
    ),
    fromPathExists: vi.fn(async () => false),
    isRegisteredContentUrl: vi.fn(async () => false),
    create: vi.fn(async (values: Record<string, unknown>) => {
      row = redirectRow(values)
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
    restore: vi.fn(async () => row),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createRedirectsService({ repository: repository as never, audit })
  return { service, repository }
}

describe('servicio de redirecciones', () => {
  it('rechaza autorreferencia, ciclos y URLs canónicas', async () => {
    const { service, repository } = setup()
    await expect(
      service.create({ fromPath: '/a', toPath: '/a', statusCode: 301 }, actor),
    ).rejects.toThrow('sí misma')
    await expect(
      service.create({ fromPath: '/a', toPath: '/b', statusCode: 301 }, actor),
    ).rejects.toThrow('ciclo')
    repository.isRegisteredContentUrl.mockResolvedValueOnce(true)
    await expect(
      service.create({ fromPath: '/a', toPath: '/', statusCode: 301 }, actor),
    ).rejects.toThrow('canónica')
    repository.fromPathExists.mockResolvedValueOnce(true)
    await expect(
      service.create({ fromPath: '/a', toPath: '/', statusCode: 301 }, actor),
    ).rejects.toThrow('ya está registrado')
  })

  it('crea redirecciones internas y externas normales', async () => {
    const { service } = setup()
    await expect(
      service.create({ fromPath: '/viejo/', toPath: '/nuevo/', statusCode: 308 }, actor),
    ).resolves.toMatchObject({ fromPath: '/viejo', toPath: '/nuevo', statusCode: 308 })
    await expect(
      service.create(
        { fromPath: '/externo', toPath: 'https://example.test/ruta', statusCode: 302 },
        actor,
      ),
    ).resolves.toMatchObject({ toPath: 'https://example.test/ruta' })
  })

  it('actualiza y detecta conflictos al cambiar el origen', async () => {
    const { service, repository } = setup()
    await expect(service.update(REDIRECT_ID, { toPath: '/destino' }, actor)).resolves.toMatchObject(
      { toPath: '/destino' },
    )
    repository.fromPathExists.mockResolvedValueOnce(true)
    await expect(service.update(REDIRECT_ID, { fromPath: '/otro' }, actor)).rejects.toThrow(
      'ya está registrado',
    )
    repository.findById.mockResolvedValueOnce(redirectRow({ deletedAt: new Date() }))
    await expect(service.update(REDIRECT_ID, { toPath: '/x' }, actor)).rejects.toThrow('eliminada')
  })

  it('lista, consulta y elimina redirecciones', async () => {
    const { service, repository } = setup()
    expect((await service.list({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    await expect(service.getById(REDIRECT_ID)).resolves.toMatchObject({ id: REDIRECT_ID })
    await expect(service.delete(REDIRECT_ID, actor)).resolves.toBeUndefined()
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.getById(REDIRECT_ID)).rejects.toThrow('No se encontró')
  })
})

describe('servicio de redirecciones — ramas adicionales', () => {
  it('guarda motivo y actualiza código, destino y motivo', async () => {
    const { service } = setup()
    await expect(
      service.create(
        { fromPath: '/antiguo', toPath: '/nuevo', statusCode: 302, reason: 'Cambio' },
        actor,
      ),
    ).resolves.toMatchObject({ reason: 'Cambio' })
    await expect(
      service.update(
        REDIRECT_ID,
        { statusCode: 308, reason: null, toPath: 'https://example.test' },
        actor,
      ),
    ).resolves.toMatchObject({ statusCode: 308, reason: null })
    await expect(service.update(REDIRECT_ID, { toPath: '/antiguo' }, actor)).rejects.toThrow(
      'sí misma',
    )
  })

  it('cubre listado paginado y eliminación inexistente', async () => {
    const { service, repository } = setup()
    expect((await service.list({ page: 2, pageSize: 5, q: 'inicio' })).meta.total).toBe(1)
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.delete(REDIRECT_ID, actor)).rejects.toThrow('No se encontró')
  })

  it('restaura una redirección eliminada', async () => {
    const { service, repository } = setup()
    repository.findById.mockResolvedValueOnce(redirectRow({ deletedAt: new Date() }))
    repository.restore.mockImplementationOnce(async () => redirectRow())

    const restored = await service.restore(REDIRECT_ID, actor)

    expect(restored.deletedAt).toBeNull()
    expect(repository.restore).toHaveBeenCalled()
  })

  it('no repite la restauración si ya está activa', async () => {
    const { service, repository } = setup()
    const restored = await service.restore(REDIRECT_ID, actor)
    expect(restored.deletedAt).toBeNull()
    expect(repository.restore).not.toHaveBeenCalled()
  })
})

describe('resolución pública de redirecciones', () => {
  it('devuelve la redirección activa normalizada', async () => {
    const { service } = setup()
    await expect(service.resolve('/b/')).resolves.toMatchObject({
      fromPath: '/b',
      toPath: '/a',
      statusCode: 301,
    })
  })

  it('responde 404 cuando no hay redirección', async () => {
    const { service } = setup()
    await expect(service.resolve('/no-existe')).rejects.toThrow('No se encontró una redirección')
  })
})
