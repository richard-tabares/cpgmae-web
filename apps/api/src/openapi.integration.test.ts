import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from './app.js'
import { loadEnv } from './config/env.js'
import { createContainer } from './container.js'
import { createFakeDatabase } from './db/test/fake-database.js'
import { openApiDocument } from './modules/openapi/document.js'

function createTestApp() {
  const env = loadEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_VERSION: 'test',
    DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
    BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
  })
  return createApp(createContainer(env, { database: createFakeDatabase() }))
}

describe('GET /api/openapi.json', () => {
  it('publica el documento sin sesión, sin caché y con todas las rutas', async () => {
    const response = await request(createTestApp()).get('/api/openapi.json')

    expect(response.status).toBe(200)
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.headers['x-powered-by']).toBeUndefined()
    expect(response.body).toMatchObject({
      openapi: '3.1.0',
      info: { title: 'CPGMAE API' },
    })
    expect(Object.keys((response.body as { paths: object }).paths).sort()).toEqual(
      Object.keys(openApiDocument.paths ?? {}).sort(),
    )
    expect(JSON.stringify(response.body)).not.toContain('test-secret')
  })

  it('incluye los flujos públicos y administrativos críticos', async () => {
    const response = await request(createTestApp()).get('/api/openapi.json')
    const paths = (response.body as { paths: Record<string, unknown> }).paths

    for (const path of [
      '/api/health',
      '/api/health/ready',
      '/api/openapi.json',
      '/api/docs',
      '/api/v1/pages',
      '/api/v1/news',
      '/api/v1/search',
      '/api/v1/pqrsd',
      '/api/v1/admin/pqrsd',
      '/api/v1/admin/pqrsd/reports/export.csv',
      '/api/v1/admin/users',
      '/api/v1/admin/roles',
      '/api/v1/admin/audit',
      '/api/auth/sign-in/email',
      '/api/auth/two-factor/verify-totp',
    ]) {
      expect(paths).toHaveProperty(path)
    }
  })
})
