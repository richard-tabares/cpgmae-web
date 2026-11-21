import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { healthResponseSchema } from '@cpgmae/contracts/common'
import { createApp } from '../../app.js'
import { loadEnv } from '../../config/env.js'
import { createContainer } from '../../container.js'
import { createFakeDatabase } from '../../db/test/fake-database.js'
import { AppError } from '../../http/errors/app-error.js'
import { validateResponse } from '../../http/response-validation.js'
import { openApiDocument } from './document.js'
import { openApiOperations } from './registry.js'
import { serializeOpenApiDocument } from './snapshot.js'

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const
const snapshotUrl = new URL('./openapi.snapshot.json', import.meta.url)

function operations() {
  return Object.entries(openApiDocument.paths ?? {}).flatMap(([path, item]) =>
    HTTP_METHODS.flatMap((method) => {
      const operation = item?.[method]
      return operation === undefined ? [] : [{ path, method, operation }]
    }),
  )
}

describe('documento OpenAPI', () => {
  it('publica OpenAPI 3.1 con todas las rutas de la fase', () => {
    expect(openApiDocument.openapi).toBe('3.1.0')
    expect(openApiDocument.info.title).toBe('CPGMAE API')
    expect(Object.keys(openApiDocument.paths ?? {}).length).toBeGreaterThanOrEqual(170)
    for (const path of [
      '/api/health',
      '/api/health/ready',
      '/api/openapi.json',
      '/api/v1/auth/me',
      '/api/v1/security/csrf',
      '/api/v1/search',
      '/api/v1/pqrsd',
      '/api/v1/admin/pqrsd/reports/export.csv',
      '/api/auth/sign-in/email',
    ]) {
      expect(openApiDocument.paths?.[path]).toBeDefined()
    }
  })

  it('registra operaciones únicas, documentadas y con errores uniformes', () => {
    const ids = new Set<string>()
    for (const { path, method, operation } of operations()) {
      expect(operation.summary, `${method} ${path}`).toBeTruthy()
      expect(operation.tags, `${method} ${path}`).not.toHaveLength(0)
      expect(operation.responses?.['400'], `${method} ${path}`).toEqual({
        $ref: '#/components/responses/ErrorResponse',
      })
      expect(operation.responses?.['500'], `${method} ${path}`).toBeDefined()
      const operationId = operation.operationId
      expect(operationId).toBeTruthy()
      if (operationId !== undefined) {
        expect(ids.has(operationId), operationId).toBe(false)
        ids.add(operationId)
      }
    }
    expect(ids.size).toBe(operations().length)
  })

  it('protege las rutas administrativas y exige CSRF en mutaciones de /api/v1', () => {
    for (const { path, method, operation } of operations()) {
      const security = JSON.stringify(operation.security ?? [])
      if (path.startsWith('/api/v1/admin') || path === '/api/v1/auth/me') {
        expect(security, `${method} ${path}`).toContain('cookieAuth')
      }
      if (path.startsWith('/api/v1') && method !== 'get') {
        expect(security, `${method} ${path}`).toContain('csrfToken')
      }
    }
  })

  it('conserva el esquema uniforme de error y los esquemas compartidos', () => {
    const errorResponse = openApiDocument.components?.responses?.ErrorResponse as
      | {
          description?: unknown
          content?: Record<string, { schema?: { $ref?: string } }>
        }
      | undefined
    expect(typeof errorResponse?.description).toBe('string')
    expect(errorResponse?.content?.['application/json']?.schema?.$ref).toBe(
      '#/components/schemas/errorResponseSchema',
    )
    for (const schema of [
      'healthResponseSchema',
      'errorResponseSchema',
      'pageResponseSchema',
      'pqrsdReceiptResponseSchema',
    ]) {
      expect(openApiDocument.components?.schemas?.[schema]).toBeDefined()
    }
  })

  it('no contiene secretos ni datos personales de ejemplo', () => {
    const text = JSON.stringify(openApiDocument)
    expect(text).not.toContain('BETTER_AUTH_SECRET')
    expect(text).not.toContain('test-secret')
    expect(text).not.toContain('ana-pqrsd@example.test')
    expect(text).not.toMatch(/@example\.(com|org|net)/)
    expect(text).not.toContain('RESEND_API_KEY')
  })

  it('coincide con el snapshot versionado', async () => {
    const snapshot = await readFile(snapshotUrl, 'utf8')
    expect(serializeOpenApiDocument(openApiDocument)).toBe(snapshot)
  })

  it('publica el documento en /api/openapi.json sin caché', async () => {
    const app = createApp(
      createContainer(
        loadEnv({
          NODE_ENV: 'test',
          LOG_LEVEL: 'silent',
          APP_VERSION: 'test',
          DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
          BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
        }),
        { database: createFakeDatabase() },
      ),
    )
    const response = await request(app).get('/api/openapi.json')
    expect(response.status).toBe(200)
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.body).toMatchObject({ openapi: '3.1.0' })
  })

  it('mantiene una operación registrada por cada ruta publicada', () => {
    const documented = new Set(
      operations().map(({ path, method }) => `${method.toUpperCase()} ${path}`),
    )
    const registered = new Set(
      openApiOperations.map(({ path, method }) => `${method.toUpperCase()} ${path}`),
    )
    expect(documented).toEqual(registered)
  })
})

describe('validación de respuestas', () => {
  const valid = {
    data: {
      status: 'ok',
      service: 'cpgmae-api',
      version: 'test',
      uptimeSeconds: 1,
      timestamp: '2026-01-01T00:00:00.000Z',
    },
    meta: {},
  }

  it('acepta una respuesta conforme al contrato', () => {
    expect(validateResponse(healthResponseSchema, valid)).toEqual(valid)
  })

  it('detecta un campo faltante en desarrollo y pruebas', () => {
    expect(() =>
      validateResponse(
        healthResponseSchema,
        { data: { ...valid.data, uptimeSeconds: undefined }, meta: {} },
        'health',
      ),
    ).toThrowError(AppError)
  })
})
