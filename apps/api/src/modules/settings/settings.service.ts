import {
  SETTING_VALUE_SCHEMAS,
  type PublicSettings,
  type Setting,
  type SettingKey,
  type UpdateSettingInput,
} from '@cpgmae/contracts/content'
import type { AuditService } from '../auth/audit.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta } from '../../http/pagination.js'
import type { createSettingsRepository } from './settings.repository.js'

type SettingsRepository = ReturnType<typeof createSettingsRepository>
type SettingRow = NonNullable<Awaited<ReturnType<SettingsRepository['findByKey']>>>

const PRIVATE_SETTING_KEYS = new Set(['site.maintenance.enabled', 'pqrsd.retention_years'])

export function createSettingsService({
  repository,
  audit,
}: {
  repository: SettingsRepository
  audit: AuditService
}) {
  function toSetting(row: SettingRow): Setting {
    return {
      id: row.id,
      key: row.key as SettingKey,
      value: row.value,
      scope: row.scope === 'private' ? 'private' : 'public',
      description: row.description,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function assertValue(key: SettingKey, value: unknown) {
    const schema = SETTING_VALUE_SCHEMAS[key] as
      (typeof SETTING_VALUE_SCHEMAS)[SettingKey] | undefined
    if (schema === undefined) {
      throw new AppError('NOT_FOUND', 'No se encontró la configuración.')
    }
    const result = schema.safeParse(value)
    if (!result.success) {
      throw new AppError(
        'VALIDATION_ERROR',
        'El valor no corresponde al tipo de la configuración.',
        {
          details: {
            issues: result.error.issues.map((issue) => ({
              path: issue.path.join('.'),
              message: issue.message,
            })),
          },
        },
      )
    }
  }

  async function requireSetting(key: SettingKey): Promise<SettingRow> {
    const row = await repository.findByKey(key)
    if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la configuración.')
    return row
  }

  return {
    listAdmin: async () => {
      const rows = await repository.list({})
      return {
        items: rows.map(toSetting),
        meta: paginationMeta({ page: 1, pageSize: 100 }, rows.length),
      }
    },
    getPublic: async (): Promise<PublicSettings> => {
      const rows = await repository.list({ publicOnly: true })
      const settings: PublicSettings = {}
      for (const row of rows) {
        if (row.scope !== 'public' || PRIVATE_SETTING_KEYS.has(row.key)) continue
        settings[row.key] = row.value
      }
      return settings
    },
    update: async (key: SettingKey, input: UpdateSettingInput, actor: Actor) => {
      assertValue(key, input.value)
      await requireSetting(key)
      const row = await repository.update(key, {
        value: input.value,
        ...(input.description === undefined ? {} : { description: input.description }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la configuración.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'setting.updated',
        entityType: 'settings',
        entityId: row.id,
        after: { key, value: row.value },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toSetting(row)
    },
    delete: async (key: SettingKey) => {
      await requireSetting(key)
      throw new AppError(
        'CONFLICT',
        'Las claves de configuración esenciales no se pueden eliminar.',
      )
    },
  }
}

export type SettingsService = ReturnType<typeof createSettingsService>
