import { createAuthMiddleware } from 'better-auth/api'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import type * as schema from '../../db/schema/index.js'
import { createAuditService } from './audit.js'

export type CreateAuthAuditHookOptions = {
  db: NodePgDatabase<typeof schema>
  logger: Logger
}

export function createAuthAuditHook({ db, logger }: CreateAuthAuditHookOptions) {
  const audit = createAuditService({ db, logger })

  return createAuthMiddleware(async (ctx) => {
    if (
      ctx.path !== '/two-factor/enable' &&
      ctx.path !== '/two-factor/disable' &&
      ctx.path !== '/change-password'
    ) {
      return
    }

    const user = ctx.context.session?.user ?? ctx.context.newSession?.user
    if (user === undefined) return

    const headers = ctx.headers ?? new Headers()

    const action =
      ctx.path === '/two-factor/enable'
        ? 'auth.mfa_enabled'
        : ctx.path === '/two-factor/disable'
          ? 'auth.mfa_disabled'
          : 'auth.password_changed'

    const after =
      ctx.path === '/two-factor/enable'
        ? { twoFactorEnabled: true }
        : ctx.path === '/two-factor/disable'
          ? { twoFactorEnabled: false }
          : { passwordChanged: true }

    await audit.record({
      actorUserId: user.id,
      action,
      entityType: 'users',
      entityId: user.id,
      after,
      ipAddress: getClientIp(headers),
      userAgent: headers.get('user-agent'),
      requestId: headers.get('x-request-id'),
    })
  })
}

function getClientIp(headers: Headers): string | null {
  const forwarded = headers.get('x-forwarded-for')
  if (forwarded !== null) {
    return forwarded.split(',')[0]?.trim() ?? null
  }

  return headers.get('x-real-ip')
}
