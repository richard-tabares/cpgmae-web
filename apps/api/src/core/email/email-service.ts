import { eq, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import { Resend } from 'resend'
import type { Env } from '../../config/env.js'
import type * as schema from '../../db/schema/index.js'
import { emailDeliveries } from '../../db/schema/email.js'
import type { EmailTemplatePayload } from './templates.js'
import { renderEmail } from './templates.js'

export type EmailMessage = EmailTemplatePayload & {
  to: string
  dedupeKey: string
  replyTo?: string
}

export type EmailSendResult = {
  deliveryId: string
  status: 'sent' | 'logged' | 'failed'
  providerId?: string
}

export type EmailService = {
  send: (message: EmailMessage) => Promise<EmailSendResult>
}

export type CreateEmailServiceOptions = {
  env: Env
  db: NodePgDatabase<typeof schema>
  logger: Logger
  client?: Resend | null
}

export function createEmailService({
  env,
  db,
  logger,
  client,
}: CreateEmailServiceOptions): EmailService {
  const resend =
    client === undefined ? (env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null) : client
  const from = env.RESEND_FROM ?? 'CPGMAE <no-reply@localhost>'

  return {
    send: async (message) => {
      const existing = await findDelivery(db, message.dedupeKey)

      if (existing?.status === 'sent' || existing?.status === 'logged') {
        return {
          deliveryId: existing.id,
          status: existing.status,
          providerId: existing.providerId ?? undefined,
        }
      }

      const deliveryId = existing
        ? await markQueued(db, existing.id)
        : await createDelivery(db, message)

      const rendered = renderEmail(message)

      if (resend === null) {
        logger.info(
          {
            deliveryId,
            template: message.template,
            recipient: maskRecipient(message.to),
          },
          'email_logged',
        )
        await markLogged(db, deliveryId)
        return { deliveryId, status: 'logged' }
      }

      try {
        const response = await resend.emails.send(
          {
            from,
            to: message.to,
            subject: rendered.subject,
            text: rendered.text,
            html: rendered.html,
            replyTo: message.replyTo,
          },
          { idempotencyKey: message.dedupeKey },
        )

        if (response.error !== null) {
          throw new Error(`${response.error.name}: ${response.error.message}`)
        }

        await markSent(db, deliveryId, response.data.id)
        logger.info(
          { deliveryId, template: message.template, recipient: maskRecipient(message.to) },
          'email_sent',
        )
        return { deliveryId, status: 'sent', providerId: response.data.id }
      } catch (error) {
        const messageText = safeErrorMessage(error)
        await markFailed(db, deliveryId, messageText)
        logger.error(
          {
            err: error,
            deliveryId,
            template: message.template,
            recipient: maskRecipient(message.to),
          },
          'email_failed',
        )
        throw error
      }
    },
  }
}

async function findDelivery(
  db: NodePgDatabase<typeof schema>,
  dedupeKey: string,
): Promise<typeof emailDeliveries.$inferSelect | undefined> {
  const [row] = await db
    .select()
    .from(emailDeliveries)
    .where(eq(emailDeliveries.dedupeKey, dedupeKey))
    .limit(1)
  return row
}

async function createDelivery(
  db: NodePgDatabase<typeof schema>,
  message: EmailMessage,
): Promise<string> {
  const rendered = renderEmail(message)
  const [row] = await db
    .insert(emailDeliveries)
    .values({
      dedupeKey: message.dedupeKey,
      recipient: message.to,
      template: message.template,
      subject: rendered.subject,
      status: 'queued',
      attempts: 1,
    })
    .onConflictDoNothing({ target: emailDeliveries.dedupeKey })
    .returning({ id: emailDeliveries.id })

  if (row !== undefined) return row.id

  const existing = await findDelivery(db, message.dedupeKey)
  if (existing === undefined) {
    throw new Error('No se pudo registrar el envío de correo.')
  }
  return existing.id
}

async function markQueued(db: NodePgDatabase<typeof schema>, deliveryId: string): Promise<string> {
  await db
    .update(emailDeliveries)
    .set({
      status: 'queued',
      attempts: sql`${emailDeliveries.attempts} + 1`,
      error: null,
      updatedAt: new Date(),
    })
    .where(eq(emailDeliveries.id, deliveryId))
  return deliveryId
}

async function markLogged(db: NodePgDatabase<typeof schema>, deliveryId: string): Promise<void> {
  await db
    .update(emailDeliveries)
    .set({ status: 'logged', sentAt: new Date(), error: null, updatedAt: new Date() })
    .where(eq(emailDeliveries.id, deliveryId))
}

async function markSent(
  db: NodePgDatabase<typeof schema>,
  deliveryId: string,
  providerId: string,
): Promise<void> {
  await db
    .update(emailDeliveries)
    .set({
      status: 'sent',
      providerId,
      sentAt: new Date(),
      error: null,
      updatedAt: new Date(),
    })
    .where(eq(emailDeliveries.id, deliveryId))
}

async function markFailed(
  db: NodePgDatabase<typeof schema>,
  deliveryId: string,
  error: string,
): Promise<void> {
  await db
    .update(emailDeliveries)
    .set({ status: 'failed', error: error.slice(0, 500), updatedAt: new Date() })
    .where(eq(emailDeliveries.id, deliveryId))
}

function maskRecipient(recipient: string): string {
  const [local, domain] = recipient.split('@')
  if (domain === undefined || local === undefined || local.length === 0) return '***'
  return `${local.slice(0, 1)}***@${domain}`
}

function safeErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Error desconocido al enviar el correo.'
}
