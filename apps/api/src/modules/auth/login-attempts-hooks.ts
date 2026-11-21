import { APIError, createAuthMiddleware, isAPIError } from 'better-auth/api'
import type { AuthMiddleware } from 'better-auth/api'
import type { Logger } from 'pino'
import type { Env } from '../../config/env.js'
import { getClientIp } from '../../http/security/client-ip.js'
import type { LoginAttemptsService } from './login-attempts.js'

type AuthHookContext = {
  path: string
  body?: unknown
  headers?: Headers
  context: {
    returned?: unknown
  }
}

function emailFromBody(body: unknown): string | null {
  if (typeof body !== 'object' || body === null) return null
  const email = (body as { email?: unknown }).email
  return typeof email === 'string' && email.trim().length > 0 ? email : null
}

function userFromReturned(returned: unknown): { id: string } | null {
  if (typeof returned !== 'object' || returned === null) return null
  const user = (returned as { user?: unknown }).user
  if (typeof user !== 'object' || user === null) return null
  const id = (user as { id?: unknown }).id
  return typeof id === 'string' ? { id } : null
}

function rateLimitError(retryAfterSeconds: number): APIError {
  return new APIError(
    'TOO_MANY_REQUESTS',
    { message: 'Demasiados intentos de inicio de sesión. Intenta más tarde.' },
    {
      'Retry-After': String(retryAfterSeconds),
      'X-Retry-After': String(retryAfterSeconds),
    },
  )
}

export function createLoginAttemptsBeforeHook({
  service,
  windowMs,
  max,
  trustProxy,
  nodeEnv,
  logger,
}: {
  service: LoginAttemptsService
  windowMs: number
  max: number
  trustProxy: Env['TRUST_PROXY']
  nodeEnv: Env['NODE_ENV']
  logger: Logger
}): AuthMiddleware {
  return createAuthMiddleware(async (ctx) => {
    if (ctx.path !== '/sign-in/email') return

    const email = emailFromBody((ctx as AuthHookContext).body)
    if (email === null) return

    const headers = ctx.headers ?? new Headers()
    const ipAddress = getClientIp(headers, trustProxy, nodeEnv)

    let lockout: Awaited<ReturnType<LoginAttemptsService['getLockout']>>
    try {
      lockout = await service.getLockout({ email, ipAddress, windowMs, max })
    } catch (error) {
      logger.error({ err: error }, 'login_attempt_query_failed')
      throw new APIError('SERVICE_UNAVAILABLE', {
        message: 'No se pudo validar el intento de inicio de sesión.',
      })
    }

    if (lockout.locked) throw rateLimitError(lockout.retryAfterSeconds)
  })
}

export function createLoginAttemptsAfterHook({
  service,
  trustProxy,
  nodeEnv,
}: {
  service: LoginAttemptsService
  trustProxy: Env['TRUST_PROXY']
  nodeEnv: Env['NODE_ENV']
}): AuthMiddleware {
  return createAuthMiddleware(async (ctx) => {
    if (ctx.path !== '/sign-in/email') return

    const email = emailFromBody((ctx as AuthHookContext).body)
    if (email === null) return

    const headers = ctx.headers ?? new Headers()
    const ipAddress = getClientIp(headers, trustProxy, nodeEnv)
    const userAgent = headers.get('user-agent')
    const returned = (ctx as AuthHookContext).context.returned
    const user = userFromReturned(returned)

    if (isAPIError(returned)) {
      await service.record({ email, ipAddress, userAgent, successful: false })
      return
    }

    if (user !== null) {
      await service.record({
        email,
        userId: user.id,
        ipAddress,
        userAgent,
        successful: true,
      })
      return
    }

    if (typeof returned === 'object' && returned !== null) {
      await service.record({ email, ipAddress, userAgent, successful: true })
    }
  })
}
