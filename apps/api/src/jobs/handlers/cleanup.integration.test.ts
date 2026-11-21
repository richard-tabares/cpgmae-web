import { eq } from 'drizzle-orm'
import pino from 'pino'
import { describe, expect, it } from 'vitest'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import {
  createEmailDeliveriesCleanupHandler,
  createLoginAttemptsCleanupHandler,
  createSessionCleanupHandler,
} from './cleanup.js'

describe('limpiezas programadas', () => {
  it('elimina sesiones vencidas, intentos antiguos y correos antiguos', async () => {
    await withRollbackTransaction(async (db) => {
      const [user] = await db
        .insert(schema.users)
        .values({ name: 'Usuario de limpieza', email: 'cleanup@example.test' })
        .returning({ id: schema.users.id })

      if (user === undefined) throw new Error('No se creó el usuario de prueba.')

      await db.insert(schema.sessions).values({
        token: 'session-cleanup-token',
        userId: user.id,
        expiresAt: new Date('2020-01-01T00:00:00.000Z'),
      })

      await db.insert(schema.loginAttempts).values({
        email: 'cleanup@example.test',
        successful: false,
        createdAt: new Date('2020-01-01T00:00:00.000Z'),
      })

      await db.insert(schema.emailDeliveries).values({
        dedupeKey: 'cleanup-email',
        recipient: 'cleanup@example.test',
        template: 'system.alert',
        subject: 'Limpieza',
        status: 'sent',
        createdAt: new Date('2020-01-01T00:00:00.000Z'),
      })

      await createSessionCleanupHandler({ db, logger: pino({ level: 'silent' }) })()
      await createLoginAttemptsCleanupHandler({ db, logger: pino({ level: 'silent' }) })()
      await createEmailDeliveriesCleanupHandler({ db, logger: pino({ level: 'silent' }) })()

      const sessions = await db
        .select({ id: schema.sessions.id })
        .from(schema.sessions)
        .where(eq(schema.sessions.token, 'session-cleanup-token'))
      const attempts = await db
        .select({ id: schema.loginAttempts.id })
        .from(schema.loginAttempts)
        .where(eq(schema.loginAttempts.email, 'cleanup@example.test'))
      const deliveries = await db
        .select({ id: schema.emailDeliveries.id })
        .from(schema.emailDeliveries)
        .where(eq(schema.emailDeliveries.dedupeKey, 'cleanup-email'))

      expect(sessions).toHaveLength(0)
      expect(attempts).toHaveLength(0)
      expect(deliveries).toHaveLength(0)
    })
  })
})
