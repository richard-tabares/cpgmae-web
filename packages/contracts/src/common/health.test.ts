import { describe, expect, it } from 'vitest'
import {
  healthDataSchema,
  healthResponseSchema,
  readinessDataSchema,
  readinessResponseSchema,
} from './health.js'

const validHealth = {
  status: 'ok',
  service: 'cpgmae-api',
  version: '0.0.0',
  uptimeSeconds: 42,
  timestamp: '2026-11-19T12:00:00.000Z',
}

describe('healthDataSchema', () => {
  it('acepta un health válido', () => {
    expect(healthDataSchema.parse(validHealth)).toEqual(validHealth)
  })

  it('rechaza un estado distinto de ok', () => {
    expect(healthDataSchema.safeParse({ ...validHealth, status: 'degraded' }).success).toBe(false)
  })

  it('rechaza un servicio distinto de cpgmae-api', () => {
    expect(healthDataSchema.safeParse({ ...validHealth, service: 'otro' }).success).toBe(false)
  })

  it('rechaza un tiempo en ejecución negativo o decimal', () => {
    expect(healthDataSchema.safeParse({ ...validHealth, uptimeSeconds: -1 }).success).toBe(false)
    expect(healthDataSchema.safeParse({ ...validHealth, uptimeSeconds: 1.5 }).success).toBe(false)
  })

  it('rechaza una fecha con offset', () => {
    expect(
      healthDataSchema.safeParse({
        ...validHealth,
        timestamp: '2026-11-19T12:00:00-05:00',
      }).success,
    ).toBe(false)
  })
})

describe('healthResponseSchema', () => {
  it('acepta el envelope con metadatos vacíos', () => {
    expect(healthResponseSchema.parse({ data: validHealth, meta: {} })).toEqual({
      data: validHealth,
      meta: {},
    })
  })

  it('rechaza un envelope sin datos', () => {
    expect(healthResponseSchema.safeParse({ meta: {} }).success).toBe(false)
  })
})

describe('readinessDataSchema', () => {
  const validReadiness = {
    status: 'ok',
    service: 'cpgmae-api',
    version: '0.0.0',
    timestamp: '2026-11-19T12:00:00.000Z',
    checks: {
      database: { status: 'ok', latencyMs: 2 },
    },
  }

  it('acepta el chequeo de base de datos', () => {
    expect(readinessDataSchema.parse(validReadiness)).toEqual(validReadiness)
  })

  it('rechaza la ausencia del chequeo de base de datos', () => {
    expect(readinessDataSchema.safeParse({ ...validReadiness, checks: {} }).success).toBe(false)
  })

  it('rechaza una latencia negativa', () => {
    expect(
      readinessDataSchema.safeParse({
        ...validReadiness,
        checks: { database: { status: 'ok', latencyMs: -1 } },
      }).success,
    ).toBe(false)
  })

  it('acepta chequeos futuros adicionales', () => {
    expect(
      readinessDataSchema.safeParse({
        ...validReadiness,
        checks: {
          database: { status: 'ok', latencyMs: 2 },
          queue: { status: 'ok', latencyMs: 1 },
        },
      }).success,
    ).toBe(true)
  })
})

describe('readinessResponseSchema', () => {
  it('acepta el envelope de readiness', () => {
    expect(
      readinessResponseSchema.parse({
        data: {
          status: 'ok',
          service: 'cpgmae-api',
          version: '0.0.0',
          timestamp: '2026-11-19T12:00:00.000Z',
          checks: { database: { status: 'ok', latencyMs: 2 } },
        },
        meta: {},
      }),
    ).toBeDefined()
  })
})
