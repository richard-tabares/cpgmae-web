import { createAuthMiddleware } from 'better-auth/api'
import { eq } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import * as schema from '../../db/schema/index.js'

export type CreatePasswordStateHookOptions = {
  db: NodePgDatabase<typeof schema>
  logger: Logger
}

export function createPasswordStateHook({ db, logger }: CreatePasswordStateHookOptions) {
  return createAuthMiddleware(async (ctx) => {
    if (ctx.path !== '/change-password') {
      return
    }

    const user = ctx.context.session?.user ?? ctx.context.newSession?.user
    if (user === undefined) {
      return
    }

    try {
      await db
        .update(schema.users)
        .set({ mustChangePassword: false, updatedAt: new Date() })
        .where(eq(schema.users.id, user.id))
    } catch (error) {
      logger.error({ err: error, userId: user.id }, 'auth_clear_must_change_password_failed')
    }
  })
}
