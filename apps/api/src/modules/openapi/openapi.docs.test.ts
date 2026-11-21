import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../../app.js'
import { loadEnv } from '../../config/env.js'
import { createContainer } from '../../container.js'
import { createFakeDatabase } from '../../db/test/fake-database.js'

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

describe('GET /api/docs', () => {
  it('sirve la documentación sin sesión, sin caché y con CSP específica', async () => {
    const response = await request(createTestApp()).get('/api/docs')
    const html = response.text
    const nonce =
      /<script nonce="([^"]+)" defer src="\/api\/docs\/assets\/redoc-init.js"><\/script>/.exec(
        html,
      )?.[1]

    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toContain('text/html')
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.headers['x-robots-tag']).toBe('noindex')
    expect(response.headers['content-security-policy']).toContain("default-src 'none'")
    expect(response.headers['content-security-policy']).toContain("script-src 'self'")
    expect(response.headers['content-security-policy']).toContain("connect-src 'self'")
    expect(response.headers['content-security-policy']).toContain("frame-ancestors 'none'")
    expect(nonce).toBeTruthy()
    if (nonce !== undefined) {
      expect(response.headers['content-security-policy']).toContain(`'nonce-${nonce}'`)
    }
  })

  it('incluye descarga, estados y enlace al JSON sin recursos externos', async () => {
    const response = await request(createTestApp()).get('/api/docs')
    const html = response.text

    expect(html).toContain('<html lang="es" class="dark">')
    expect(html).toContain('CPGMAE API')
    expect(html).toContain('Descargar OpenAPI')
    expect(html).toContain('download="openapi.json"')
    expect(html).toContain('/api/openapi.json')
    expect(html).toContain('/api/docs/assets/redoc-init.js')
    expect(html).toContain('Saltar a la documentación')
    expect(html).not.toMatch(/https?:\/\//)
    expect(html).not.toContain('test-secret')
  })

  it('inicializa Redoc en modo oscuro, sin telemetría y con error propio', async () => {
    const response = await request(createTestApp()).get('/api/docs/assets/redoc-init.js')
    const script = response.text

    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toContain('javascript')
    expect(script).toContain('fetch(SPEC_URL')
    expect(script).toContain("cache: 'no-store'")
    expect(script).toContain('disableTelemetry: true')
    expect(script).toContain('hideDownloadButtons: true')
    expect(script).toContain('hideLogo: true')
    expect(script).toContain('No se pudo cargar la documentación.')
    expect(script).toContain('El documento no contiene operaciones.')
    expect(script).toContain("import('./redoc.standalone.js')")
    expect(script).not.toMatch(/https?:\/\//)
  })

  it('sirve el bundle de Redoc desde el mismo origen sin CDN externo', async () => {
    const response = await request(createTestApp()).get('/api/docs/assets/redoc.standalone.js')

    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toContain('javascript')
    expect(response.text.length).toBeGreaterThan(1_000_000)
    expect(response.text).not.toContain('https://cdn.redoc.ly')
    expect(response.text).toContain('CPGMAE')
  })

  it('mantiene la CSP estricta fuera de la documentación', async () => {
    const response = await request(createTestApp()).get('/api/health')

    expect(response.headers['content-security-policy']).toContain("default-src 'none'")
    expect(response.headers['content-security-policy']).not.toContain('script-src')
    expect(response.headers['content-security-policy']).not.toContain('unsafe-inline')
  })
})
