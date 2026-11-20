import {
  errorResponseSchema,
  healthResponseSchema,
  readinessResponseSchema,
} from '@cpgmae/contracts'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from './app.js'
import { loadEnv } from './config/env.js'
import { createContainer } from './container.js'
import type { Container } from './container.js'
import { createFakeDatabase } from './db/test/fake-database.js'
import type { HealthService } from './modules/health/health.service.js'

const REQUEST_ID = '123e4567-e89b-42d3-a456-426614174000'

function createTestContainer(): Container {
  return createContainer(
    loadEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      APP_VERSION: 'test',
      DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
      BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
    }),
    { database: createFakeDatabase() },
  )
}

function createTestApp(overrides: Partial<Container> = {}) {
  return createApp({ ...createTestContainer(), ...overrides })
}

describe('GET /api/health', () => {
  it('responde el healthcheck con el contrato compartido', async () => {
    const response = await request(createTestApp()).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    )
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.headers['x-powered-by']).toBeUndefined()

    const parsed = healthResponseSchema.parse(response.body)
    expect(parsed.data.service).toBe('cpgmae-api')
    expect(parsed.data.version).toBe('test')
    expect(parsed.meta).toEqual({})
  })

  it('conserva un request ID entrante válido', async () => {
    const response = await request(createTestApp())
      .get('/api/health')
      .set('x-request-id', REQUEST_ID)

    expect(response.headers['x-request-id']).toBe(REQUEST_ID)
  })

  it('reemplaza un request ID inválido', async () => {
    const response = await request(createTestApp())
      .get('/api/health')
      .set('x-request-id', 'no-es-uuid')

    expect(response.status).toBe(200)
    expect(response.headers['x-request-id']).not.toBe('no-es-uuid')
    expect(response.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    )
  })

  it('responde 500 si el servicio de salud falla', async () => {
    const healthService = {
      getHealth: () => {
        throw new Error('fallo interno')
      },
    } satisfies HealthService

    const response = await request(createTestApp({ healthService })).get('/api/health')

    expect(response.status).toBe(500)
    expect(response.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Ocurrió un error inesperado.',
        requestId: response.headers['x-request-id'],
      },
    })
    expect(JSON.stringify(response.body)).not.toContain('fallo interno')
  })

  it('responde 500 si el health no cumple el contrato', async () => {
    const healthService = {
      getHealth: () => ({
        status: 'degraded',
        service: 'cpgmae-api',
        version: 'test',
        uptimeSeconds: 1,
        timestamp: new Date().toISOString(),
      }),
    } as unknown as HealthService

    const response = await request(createTestApp({ healthService })).get('/api/health')

    expect(response.status).toBe(500)
    expect(response.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Ocurrió un error inesperado.',
        requestId: response.headers['x-request-id'],
      },
    })
  })
})

describe('errores HTTP', () => {
  it('responde 404 uniforme para una ruta inexistente', async () => {
    const response = await request(createTestApp()).get('/api/desconocido')
    const parsed = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(404)
    expect(parsed.error.code).toBe('NOT_FOUND')
    expect(parsed.error.requestId).toBe(response.headers['x-request-id'])
  })

  it('responde 404 uniforme bajo /api/v1 sin endpoints', async () => {
    const response = await request(createTestApp()).get('/api/v1/desconocido')
    const parsed = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(404)
    expect(parsed.error.code).toBe('NOT_FOUND')
  })

  it('responde 400 uniforme ante JSON inválido', async () => {
    const response = await request(createTestApp())
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"invalid"')
    const parsed = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(parsed.error.code).toBe('VALIDATION_ERROR')
    expect(parsed.error.details).toEqual({
      issues: [{ path: '', message: 'El cuerpo debe ser un JSON válido.' }],
    })
  })

  it('responde 413 uniforme ante un cuerpo mayor a 1 MB', async () => {
    const body = JSON.stringify({ contenido: 'x'.repeat(1_100_000) })

    const response = await request(createTestApp())
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send(body)
    const parsed = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(413)
    expect(parsed.error.code).toBe('PAYLOAD_TOO_LARGE')
  })
})

describe('GET /api/health/ready', () => {
  it('responde 200 cuando la base de datos está disponible', async () => {
    const response = await request(createTestApp()).get('/api/health/ready')

    expect(response.status).toBe(200)
    expect(response.headers['cache-control']).toBe('no-store')

    const parsed = readinessResponseSchema.parse(response.body)
    expect(parsed.data.checks.database.status).toBe('ok')
    expect(parsed.data.checks.database.latencyMs).toBeGreaterThanOrEqual(0)
  })

  it('responde 503 uniforme cuando la base de datos falla', async () => {
    const container = createContainer(
      loadEnv({
        NODE_ENV: 'test',
        LOG_LEVEL: 'silent',
        APP_VERSION: 'test',
        DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
        BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
      }),
      { database: createFakeDatabase({ failHealth: true }) },
    )

    const response = await request(createApp(container)).get('/api/health/ready')
    const parsed = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(503)
    expect(parsed.error.code).toBe('SERVICE_UNAVAILABLE')
    expect(parsed.error.requestId).toBe(response.headers['x-request-id'])
    expect(JSON.stringify(parsed.error.details)).not.toContain('Base de datos no disponible')
  })
})
