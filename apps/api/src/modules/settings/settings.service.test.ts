/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { SettingKey } from '@cpgmae/contracts/content'
import type { AuditService } from '../auth/audit.js'
import { createSettingsService } from './settings.service.js'

const actor = { userId: '423e4567-e89b-42d3-a456-426614174000' }

function settingRow(overrides: Record<string, unknown> = {}) {
  return {
    id: '123e4567-e89b-42d3-a456-426614174000',
    key: 'site.name',
    value: 'CPGMAE',
    scope: 'public',
    description: 'Nombre',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function setup() {
  const rows = [
    settingRow(),
    settingRow({
      id: '223e4567-e89b-42d3-a456-426614174000',
      key: 'site.maintenance.enabled',
      value: false,
      scope: 'private',
    }),
    settingRow({
      id: '323e4567-e89b-42d3-a456-426614174000',
      key: 'site.social.links',
      value: {
        facebook: '',
        instagram: '',
        linkedin: '',
        youtube: '',
        twitter: '',
      },
      scope: 'public',
    }),
  ]
  const repository = {
    list: vi.fn(async (filters: { publicOnly?: boolean }) =>
      filters.publicOnly === true ? rows.filter((row) => row.scope === 'public') : rows,
    ),
    findByKey: vi.fn(async (key: string): Promise<Record<string, unknown> | undefined> =>
      rows.find((row) => row.key === key),
    ),
    update: vi.fn(async (key: string, patch: Record<string, unknown>) => {
      const row = rows.find((entry) => entry.key === key)
      return row === undefined ? undefined : { ...row, ...patch }
    }),
    softDelete: vi.fn(async () => undefined),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createSettingsService({ repository: repository as never, audit })
  return { service, repository, audit }
}

describe('servicio de configuración', () => {
  it('lista la configuración administrativa y oculta la privada en público', async () => {
    const { service } = setup()
    expect((await service.listAdmin()).items).toHaveLength(3)
    expect(await service.getPublic()).toEqual({
      'site.name': 'CPGMAE',
      'site.social.links': {
        facebook: '',
        instagram: '',
        linkedin: '',
        youtube: '',
        twitter: '',
      },
    })
  })

  it('valida y guarda las redes sociales por campo', async () => {
    const { service, repository } = setup()
    const value = {
      facebook: 'https://www.facebook.com/cpgmae',
      instagram: '',
      linkedin: '',
      youtube: '',
      twitter: 'https://x.com/cpgmae',
    }
    await expect(service.update('site.social.links', { value }, actor)).resolves.toMatchObject({
      value,
    })
    await expect(
      service.update('site.social.links', { value: { ...value, facebook: 'no-es-url' } }, actor),
    ).rejects.toThrow('tipo')
    expect(repository.update).toHaveBeenCalledTimes(1)
  })

  it('valida el tipo del valor antes de guardar', async () => {
    const { service, repository } = setup()
    await expect(
      service.update('site.maintenance.enabled', { value: 'true' }, actor),
    ).rejects.toThrow('tipo')
    await expect(
      service.update('site.contact.email', { value: 'no-es-correo' }, actor),
    ).rejects.toThrow('tipo')
    expect(repository.update).not.toHaveBeenCalled()
  })

  it('actualiza valores válidos y audita el cambio', async () => {
    const { service, audit } = setup()
    const setting = await service.update(
      'site.maintenance.enabled',
      { value: true, description: 'Mantenimiento' },
      actor,
    )
    expect(setting.value).toBe(true)
    expect(setting.description).toBe('Mantenimiento')
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'setting.updated', entityType: 'settings' }),
    )
  })

  it('rechaza eliminar claves esenciales y claves inexistentes', async () => {
    const { service } = setup()
    await expect(service.delete('site.name')).rejects.toThrow('esenciales')
    await expect(service.delete('site.nombre' as SettingKey)).rejects.toThrow('No se encontró')
  })
})

describe('servicio de configuración — ramas adicionales', () => {
  it('actualiza sin descripción y rechaza claves inexistentes', async () => {
    const { service } = setup()
    await expect(service.update('site.name', { value: 'Nuevo' }, actor)).resolves.toMatchObject({
      value: 'Nuevo',
    })
    await expect(
      service.update('site.nombre' as SettingKey, { value: 'X' }, actor),
    ).rejects.toThrow('No se encontró')
  })
})
