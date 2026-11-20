import { describe, expect, it } from 'vitest'
import { createHealthService } from './health.service.js'

describe('createHealthService', () => {
  it('informa el estado, servicio, versión, uptime y timestamp', () => {
    const service = createHealthService({
      version: '1.2.3',
      startedAt: new Date('2026-11-19T12:00:00.000Z'),
      now: () => new Date('2026-11-19T12:01:30.000Z'),
    })

    expect(service.getHealth()).toEqual({
      status: 'ok',
      service: 'cpgmae-api',
      version: '1.2.3',
      uptimeSeconds: 90,
      timestamp: '2026-11-19T12:01:30.000Z',
    })
  })

  it('nunca reporta un uptime negativo', () => {
    const service = createHealthService({
      version: '0.0.0',
      startedAt: new Date('2026-11-19T12:00:00.000Z'),
      now: () => new Date('2026-11-19T11:59:00.000Z'),
    })

    expect(service.getHealth().uptimeSeconds).toBe(0)
  })
})
