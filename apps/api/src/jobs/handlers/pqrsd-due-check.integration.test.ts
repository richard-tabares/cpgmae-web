import { eq } from 'drizzle-orm'
import pino from 'pino'
import { describe, expect, it, vi } from 'vitest'
import { loadEnv } from '../../config/env.js'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import { createPqrsdDueCheckHandler } from './pqrsd-due-check.js'
import type { EmailJobPayload } from '../schemas.js'

function createEnv() {
  return loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: process.env.TEST_DATABASE_URL,
    BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
    ADMIN_ALERT_EMAIL: 'alertas@example.test',
  })
}

describe('control de vencimiento PQRSD', () => {
  it('marca vencidas las solicitudes y encola la alerta', async () => {
    await withRollbackTransaction(async (db) => {
      await db.insert(schema.pqrsdRequests).values({
        radicado: 'PQRSD-2026-900001',
        consultCode: 'CODIGO1234567890',
        type: 'peticion',
        subject: 'Solicitud vencida',
        body: 'Contenido de la solicitud',
        dueAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      })

      const enqueueEmail = vi.fn<(payload: EmailJobPayload) => Promise<void>>(() =>
        Promise.resolve(),
      )
      const handler = createPqrsdDueCheckHandler({
        env: createEnv(),
        db,
        logger: pino({ level: 'silent' }),
        enqueueEmail,
      })

      await handler()

      const [request] = await db
        .select({ status: schema.pqrsdRequests.status })
        .from(schema.pqrsdRequests)
        .where(eq(schema.pqrsdRequests.radicado, 'PQRSD-2026-900001'))

      expect(request?.status).toBe('vencida')

      const [payload] = enqueueEmail.mock.calls[0] ?? []
      expect(payload?.template).toBe('pqrsd.overdue')
      expect(payload?.to).toBe('alertas@example.test')
      if (payload?.template === 'pqrsd.overdue') {
        expect(payload.data.radicado).toBe('PQRSD-2026-900001')
      }
    })
  })
})
