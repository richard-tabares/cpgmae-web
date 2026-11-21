import { eq } from 'drizzle-orm'
import pino from 'pino'
import type { Resend } from 'resend'
import { describe, expect, it, vi } from 'vitest'
import { loadEnv } from '../../config/env.js'
import { emailDeliveries } from '../../db/schema/email.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import { createEmailService } from './email-service.js'

const MESSAGE = {
  template: 'system.alert' as const,
  to: 'admin@example.test',
  dedupeKey: 'test-alert-1',
  data: { message: 'Prueba de correo' },
}

function createEnv(overrides: NodeJS.ProcessEnv = {}) {
  return loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: process.env.TEST_DATABASE_URL,
    BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
    RESEND_FROM: 'CPGMAE <no-reply@example.test>',
    ...overrides,
  })
}

function createFakeClient(send: () => Promise<unknown>): Resend {
  return { emails: { send } } as unknown as Resend
}

describe('servicio de correo', () => {
  it('registra el correo sin enviarlo cuando no hay proveedor', async () => {
    await withRollbackTransaction(async (db) => {
      const emailService = createEmailService({
        env: createEnv(),
        db,
        logger: pino({ level: 'silent' }),
        client: null,
      })

      const result = await emailService.send(MESSAGE)
      expect(result.status).toBe('logged')

      const [delivery] = await db
        .select()
        .from(emailDeliveries)
        .where(eq(emailDeliveries.dedupeKey, MESSAGE.dedupeKey))

      expect(delivery?.status).toBe('logged')
      expect(delivery?.sentAt).toBeInstanceOf(Date)
    })
  })

  it('envía con Resend y guarda el identificador del proveedor', async () => {
    await withRollbackTransaction(async (db) => {
      const send = vi.fn(() =>
        Promise.resolve({
          data: { id: 'resend-email-1' },
          error: null,
          headers: null,
        }),
      )
      const emailService = createEmailService({
        env: createEnv(),
        db,
        logger: pino({ level: 'silent' }),
        client: createFakeClient(send),
      })

      const result = await emailService.send(MESSAGE)
      expect(result.status).toBe('sent')
      expect(result.providerId).toBe('resend-email-1')
      expect(send).toHaveBeenCalledTimes(1)

      const [delivery] = await db
        .select()
        .from(emailDeliveries)
        .where(eq(emailDeliveries.dedupeKey, MESSAGE.dedupeKey))

      expect(delivery?.status).toBe('sent')
      expect(delivery?.providerId).toBe('resend-email-1')
    })
  })

  it('no reenvía un correo ya enviado con la misma clave', async () => {
    await withRollbackTransaction(async (db) => {
      const send = vi.fn(() =>
        Promise.resolve({
          data: { id: 'resend-email-2' },
          error: null,
          headers: null,
        }),
      )
      const emailService = createEmailService({
        env: createEnv(),
        db,
        logger: pino({ level: 'silent' }),
        client: createFakeClient(send),
      })

      await emailService.send(MESSAGE)
      const second = await emailService.send(MESSAGE)

      expect(second.status).toBe('sent')
      expect(send).toHaveBeenCalledTimes(1)
    })
  })

  it('marca el envío como fallido cuando el proveedor falla', async () => {
    await withRollbackTransaction(async (db) => {
      const emailService = createEmailService({
        env: createEnv(),
        db,
        logger: pino({ level: 'silent' }),
        client: createFakeClient(() => Promise.reject(new Error('proveedor caído'))),
      })

      await expect(emailService.send(MESSAGE)).rejects.toThrow('proveedor caído')

      const [delivery] = await db
        .select()
        .from(emailDeliveries)
        .where(eq(emailDeliveries.dedupeKey, MESSAGE.dedupeKey))

      expect(delivery?.status).toBe('failed')
      expect(delivery?.error).toContain('proveedor caído')
    })
  })
})
