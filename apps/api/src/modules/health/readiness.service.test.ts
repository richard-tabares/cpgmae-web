import { describe, expect, it } from 'vitest'
import { createFakeDatabase } from '../../db/test/fake-database.js'
import { AppError } from '../../http/errors/app-error.js'
import { createReadinessService } from './readiness.service.js'

describe('createReadinessService', () => {
  it('informa el chequeo de base de datos disponible', async () => {
    const service = createReadinessService({
      version: '1.2.3',
      database: createFakeDatabase({ latencyMs: 4 }),
      now: () => new Date('2026-11-19T12:00:00.000Z'),
    })

    await expect(service.getReadiness()).resolves.toEqual({
      status: 'ok',
      service: 'cpgmae-api',
      version: '1.2.3',
      timestamp: '2026-11-19T12:00:00.000Z',
      checks: { database: { status: 'ok', latencyMs: 4 } },
    })
  })

  it('convierte un fallo de base de datos en SERVICE_UNAVAILABLE', async () => {
    const service = createReadinessService({
      version: '1.2.3',
      database: createFakeDatabase({ failHealth: true }),
    })

    const error = await service.getReadiness().catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(AppError)
    const appError = error as AppError
    expect(appError.code).toBe('SERVICE_UNAVAILABLE')
    expect(appError.status).toBe(503)
    const details = appError.details as {
      checks: { database: { status: string; latencyMs: number } }
    }

    expect(details.checks.database.status).toBe('error')
    expect(details.checks.database.latencyMs).toBeGreaterThanOrEqual(0)
    expect(JSON.stringify(details)).not.toContain('Base de datos no disponible')
  })
})
