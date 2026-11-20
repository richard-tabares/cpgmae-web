import type { HealthData } from '@cpgmae/contracts'
import { SERVICE_NAME } from '../../app-info.js'

export type HealthService = {
  getHealth: () => HealthData
}

export type HealthServiceOptions = {
  version: string
  startedAt: Date
  now?: () => Date
}

export function createHealthService({
  version,
  startedAt,
  now = () => new Date(),
}: HealthServiceOptions): HealthService {
  return {
    getHealth: () => {
      const current = now()
      return {
        status: 'ok',
        service: SERVICE_NAME,
        version,
        uptimeSeconds: Math.max(0, Math.floor((current.getTime() - startedAt.getTime()) / 1000)),
        timestamp: current.toISOString(),
      }
    },
  }
}
