import { sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import type { Env } from '../../config/env.js'
import type * as schema from '../../db/schema/index.js'
import type { EmailJobPayload } from '../schemas.js'

type PqrsdOverdueRow = {
  radicado: string
  type: string
  due_at: Date
}

export type EmailEnqueuer = (payload: EmailJobPayload) => Promise<void>

export function createPqrsdDueCheckHandler({
  env,
  db,
  logger,
  enqueueEmail,
}: {
  env: Env
  db: NodePgDatabase<typeof schema>
  logger: Logger
  enqueueEmail: EmailEnqueuer
}) {
  return async (): Promise<void> => {
    const result = await db.execute<PqrsdOverdueRow>(sql`
      UPDATE pqrsd_requests
      SET status = 'vencida', updated_at = now()
      WHERE status NOT IN ('respondida', 'cerrada', 'vencida')
        AND coalesce(extended_due_at, due_at) < now()
      RETURNING radicado, type, coalesce(extended_due_at, due_at) AS due_at
    `)

    logger.info({ count: result.rows.length }, 'pqrsd_due_check_completed')

    if (env.ADMIN_ALERT_EMAIL === undefined) return

    for (const row of result.rows) {
      const dueAt = new Date(row.due_at).toISOString()
      await enqueueEmail({
        template: 'pqrsd.overdue',
        to: env.ADMIN_ALERT_EMAIL,
        dedupeKey: `pqrsd-overdue:${row.radicado}:${dueAt}`,
        data: {
          radicado: row.radicado,
          type: row.type,
          dueAt,
        },
      })
    }
  }
}
