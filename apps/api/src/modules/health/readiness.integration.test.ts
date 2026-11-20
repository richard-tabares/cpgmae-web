import { describe, expect, it } from 'vitest'
import { createDatabase } from '../../db/client.js'
import { createReadinessService } from './readiness.service.js'

function connectionString(): string {
  const url = process.env.TEST_DATABASE_URL
  if (url === undefined || url.trim().length === 0) {
    throw new Error('Falta TEST_DATABASE_URL para ejecutar las pruebas de integración.')
  }
  return url
}

describe('readiness con PostgreSQL', () => {
  it('responde disponible con la base de datos real', async () => {
    const database = createDatabase(connectionString())

    try {
      const service = createReadinessService({ version: 'test', database })
      const readiness = await service.getReadiness()

      expect(readiness.status).toBe('ok')
      expect(readiness.checks.database.status).toBe('ok')
      expect(readiness.checks.database.latencyMs).toBeGreaterThanOrEqual(0)
    } finally {
      await database.close()
    }
  })

  it('falla con SERVICE_UNAVAILABLE si el pool está cerrado', async () => {
    const database = createDatabase(connectionString())
    await database.close()

    const service = createReadinessService({ version: 'test', database })

    await expect(service.getReadiness()).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    })
  })
})
