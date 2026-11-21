import { csrfTokenResponseSchema } from '@cpgmae/contracts/security'
import type { Request, Response } from 'express'
import type { Env } from '../../config/env.js'
import { CSRF_COOKIE_NAME, CSRF_TTL_MS, readCookie } from '../../http/security/csrf.js'
import type { SecurityService } from './security.service.js'

export type SecurityController = {
  csrf: (request: Request, response: Response) => void
}

export function createSecurityController({
  service,
  nodeEnv,
  ttlMs = CSRF_TTL_MS,
}: {
  service: SecurityService
  nodeEnv: Env['NODE_ENV']
  ttlMs?: number
}): SecurityController {
  return {
    csrf: (request, response) => {
      const existing = readCookie(request.headers.cookie, CSRF_COOKIE_NAME)
      const issued = service.issueCsrf(existing)
      const maxAge = Math.max(0, Math.min(ttlMs, issued.expiresAt.getTime() - Date.now()))

      response.cookie(CSRF_COOKIE_NAME, issued.token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: nodeEnv === 'production',
        path: '/',
        maxAge,
      })
      response.setHeader('Cache-Control', 'no-store')
      response.status(200).json(
        csrfTokenResponseSchema.parse({
          data: {
            token: issued.token,
            expiresAt: issued.expiresAt.toISOString(),
          },
          meta: {},
        }),
      )
    },
  }
}
