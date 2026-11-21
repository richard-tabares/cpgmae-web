import { APIError } from 'better-auth/api'
import type { Logger } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import type { LoginAttemptsService } from './login-attempts.js'
import {
  createLoginAttemptsAfterHook,
  createLoginAttemptsBeforeHook,
} from './login-attempts-hooks.js'

function logger() {
  return { error: vi.fn() } as unknown as Logger
}

function context({
  path = '/sign-in/email',
  body = { email: 'User@Example.Test' },
  headers = new Headers({ 'user-agent': 'vitest', 'x-cpgmae-client-ip': '192.0.2.30' }),
  returned,
}: {
  path?: string
  body?: unknown
  headers?: Headers
  returned?: unknown
} = {}) {
  return { path, body, headers, context: { returned } }
}

function service(overrides: Partial<LoginAttemptsService> = {}): LoginAttemptsService {
  return {
    record: vi.fn(() => Promise.resolve()),
    getLockout: vi.fn(() => Promise.resolve({ locked: false, retryAfterSeconds: 900 })),
    ...overrides,
  }
}

function run(hook: unknown, ctx: unknown) {
  return (hook as (context: unknown) => Promise<unknown>)(ctx)
}

describe('hooks de intentos de login', () => {
  it('ignora rutas que no son de inicio de sesión', async () => {
    const fake = service()
    await run(
      createLoginAttemptsBeforeHook({
        service: fake,
        windowMs: 900_000,
        max: 5,
        trustProxy: false,
        nodeEnv: 'test',
        logger: logger(),
      }),
      context({ path: '/sign-up/email' }),
    )
    await run(
      createLoginAttemptsAfterHook({ service: fake, trustProxy: false, nodeEnv: 'test' }),
      context({ path: '/sign-up/email', returned: new APIError('BAD_REQUEST', {}) }),
    )
    expect(fake.getLockout).not.toHaveBeenCalled()
    expect(fake.record).not.toHaveBeenCalled()
  })

  it('bloquea con 429 y Retry-After', async () => {
    const fake = service({
      getLockout: vi.fn(() => Promise.resolve({ locked: true, retryAfterSeconds: 120 })),
    })
    const hook = createLoginAttemptsBeforeHook({
      service: fake,
      windowMs: 900_000,
      max: 5,
      trustProxy: false,
      nodeEnv: 'test',
      logger: logger(),
    })

    await expect(run(hook, context())).rejects.toMatchObject({ status: 'TOO_MANY_REQUESTS' })
  })

  it('falla cerrado si la consulta de bloqueo falla', async () => {
    const log = logger()
    const fake = service({
      getLockout: vi.fn(() => Promise.reject(new Error('db down'))),
    })
    const hook = createLoginAttemptsBeforeHook({
      service: fake,
      windowMs: 900_000,
      max: 5,
      trustProxy: false,
      nodeEnv: 'test',
      logger: log,
    })

    await expect(run(hook, context())).rejects.toMatchObject({ status: 'SERVICE_UNAVAILABLE' })
    expect(log.error).toHaveBeenCalled()
  })

  it('registra fallos de credenciales sin secretos', async () => {
    const fake = service()
    await run(
      createLoginAttemptsAfterHook({ service: fake, trustProxy: false, nodeEnv: 'test' }),
      context({ returned: new APIError('UNAUTHORIZED', { message: 'Credenciales inválidas' }) }),
    )

    expect(fake.record).toHaveBeenCalledWith({
      email: 'User@Example.Test',
      ipAddress: '192.0.2.30',
      userAgent: 'vitest',
      successful: false,
    })
  })

  it('registra éxitos con usuario', async () => {
    const fake = service()
    await run(
      createLoginAttemptsAfterHook({ service: fake, trustProxy: false, nodeEnv: 'test' }),
      context({ returned: { user: { id: 'user-1' }, token: 'no-log' } }),
    )

    expect(fake.record).toHaveBeenCalledWith({
      email: 'User@Example.Test',
      userId: 'user-1',
      ipAddress: '192.0.2.30',
      userAgent: 'vitest',
      successful: true,
    })
  })

  it('reinicia el contador cuando la contraseña es válida aunque MFA quede pendiente', async () => {
    const fake = service()
    await run(
      createLoginAttemptsAfterHook({ service: fake, trustProxy: false, nodeEnv: 'test' }),
      context({ returned: { twoFactorRedirect: true } }),
    )

    expect(fake.record).toHaveBeenCalledWith({
      email: 'User@Example.Test',
      ipAddress: '192.0.2.30',
      userAgent: 'vitest',
      successful: true,
    })
  })

  it('ignora contextos sin correo o sin respuesta reconocible', async () => {
    const fake = service()
    const after = createLoginAttemptsAfterHook({
      service: fake,
      trustProxy: false,
      nodeEnv: 'test',
    })
    await run(after, context({ body: {} }))
    await run(after, context({ returned: undefined }))
    expect(fake.record).not.toHaveBeenCalled()
  })
})
