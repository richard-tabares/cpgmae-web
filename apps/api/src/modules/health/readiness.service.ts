import type { ReadinessData } from '@cpgmae/contracts'
import { SERVICE_NAME } from '../../app-info.js'
import type { Database } from '../../db/client.js'
import { AppError } from '../../http/errors/app-error.js'

export type ReadinessService = {
  getReadiness: () => Promise<ReadinessData>
}

export type ReadinessServiceOptions = {
  version: string
  database: Pick<Database, 'checkHealth'>
  now?: () => Date
}

export function createReadinessService({
  version,
  database,
  now = () => new Date(),
}: ReadinessServiceOptions): ReadinessService {
  return {
    getReadiness: async () => {
      const startedAt = performance.now()

      try {
        const { latencyMs } = await database.checkHealth()
        return {
          status: 'ok',
          service: SERVICE_NAME,
          version,
          timestamp: now().toISOString(),
          checks: { database: { status: 'ok', latencyMs } },
        }
      } catch {
        const latencyMs = Math.max(0, Math.round(performance.now() - startedAt))
        throw new AppError('SERVICE_UNAVAILABLE', 'La base de datos no está disponible.', {
          details: {
            checks: {
              database: { status: 'error', latencyMs },
            },
          },
        })
      }
    },
  }
}
