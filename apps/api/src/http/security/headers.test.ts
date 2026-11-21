import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createNoStoreMiddleware, createSecurityHeaders } from './headers.js'

function app() {
  const instance = express()
  instance.disable('x-powered-by')
  instance.use(createSecurityHeaders())
  instance.use(createNoStoreMiddleware())
  instance.get('/api/health', (_request, response) => response.json({ ok: true }))
  instance.get('/api/auth/ok', (_request, response) => response.json({ ok: true }))
  instance.get('/api/v1/auth/me', (_request, response) => response.json({ ok: true }))
  instance.get('/api/v1/security/csrf', (_request, response) => response.json({ ok: true }))
  instance.get('/api/v1/pages', (_request, response) => response.json({ ok: true }))
  return instance
}

describe('cabeceras de seguridad', () => {
  it('aplica las cabeceras endurecidas sin HSTS ni X-Powered-By', async () => {
    const response = await request(app()).get('/api/health')

    expect(response.headers['content-security-policy']).toContain("default-src 'none'")
    expect(response.headers['content-security-policy']).toContain("frame-ancestors 'none'")
    expect(response.headers['x-content-type-options']).toBe('nosniff')
    expect(response.headers['x-frame-options']).toBe('DENY')
    expect(response.headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
    expect(response.headers['cross-origin-opener-policy']).toBe('same-origin')
    expect(response.headers['cross-origin-resource-policy']).toBe('same-origin')
    expect(response.headers['permissions-policy']).toBe(
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    )
    expect(response.headers['strict-transport-security']).toBeUndefined()
    expect(response.headers['x-powered-by']).toBeUndefined()
    expect(response.headers['access-control-allow-origin']).toBeUndefined()
  })

  it.each(['/api/auth/ok', '/api/v1/auth/me', '/api/v1/security/csrf'])(
    'marca no-store en %s',
    async (path) => {
      const response = await request(app()).get(path)
      expect(response.headers['cache-control']).toBe('no-store')
    },
  )

  it('no aplica no-store fuera de las rutas sensibles', async () => {
    const response = await request(app()).get('/api/v1/pages')
    expect(response.headers['cache-control']).toBeUndefined()
  })
})
