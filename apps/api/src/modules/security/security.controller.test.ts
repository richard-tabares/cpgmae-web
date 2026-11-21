import { csrfTokenResponseSchema } from '@cpgmae/contracts/security'
import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createCsrfService } from '../../http/security/csrf.js'
import { createSecurityController } from './security.controller.js'
import { createSecurityService } from './security.service.js'

const SECRET = 'test-secret-with-at-least-thirty-two-characters'

function app(nodeEnv: 'development' | 'production' = 'development') {
  const csrf = createCsrfService({ secret: SECRET })
  const controller = createSecurityController({
    service: createSecurityService({ csrf }),
    nodeEnv,
  })
  const instance = express()
  instance.get('/api/v1/security/csrf', controller.csrf)
  return instance
}

describe('endpoint CSRF', () => {
  it('emite token, cookie y cuerpo contractual', async () => {
    const response = await request(app()).get('/api/v1/security/csrf')

    expect(response.status).toBe(200)
    const parsed = csrfTokenResponseSchema.parse(response.body)
    expect(parsed.data.token.length).toBeGreaterThan(32)
    expect(response.headers['cache-control']).toBe('no-store')
    const setCookie = response.headers['set-cookie']
    const cookie = Array.isArray(setCookie) ? setCookie.join(';') : String(setCookie)
    expect(cookie).toContain('cpgmae.csrf=')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')
    expect(cookie).toContain('Path=/')
    expect(cookie).not.toContain('Secure')
  })

  it('marca Secure en producción', async () => {
    const response = await request(app('production')).get('/api/v1/security/csrf')
    const setCookie = response.headers['set-cookie']
    const cookie = Array.isArray(setCookie) ? setCookie.join(';') : String(setCookie)
    expect(cookie).toContain('Secure')
  })

  it('reutiliza un token válido', async () => {
    const agent = request.agent(app())
    const first = await agent.get('/api/v1/security/csrf')
    const second = await agent.get('/api/v1/security/csrf')

    expect(second.status).toBe(200)
    const firstBody = first.body as { data: { token: string; expiresAt: string } }
    const secondBody = second.body as { data: { token: string; expiresAt: string } }
    expect(secondBody.data.token).toBe(firstBody.data.token)
    expect(secondBody.data.expiresAt).toBe(firstBody.data.expiresAt)
  })

  it('emite uno nuevo si la cookie no es válida', async () => {
    const first = await request(app()).get('/api/v1/security/csrf')
    const second = await request(app())
      .get('/api/v1/security/csrf')
      .set('Cookie', 'cpgmae.csrf=invalido')

    expect((second.body as { data: { token: string } }).data.token).not.toBe(
      (first.body as { data: { token: string } }).data.token,
    )
  })
})
