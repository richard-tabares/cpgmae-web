import { eq } from 'drizzle-orm'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pino from 'pino'
import type { Pool } from 'pg'
import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'
import { errorResponseSchema } from '@cpgmae/contracts/common'
import { pqrsdPublicResponseSchema, pqrsdReceiptResponseSchema } from '@cpgmae/contracts/pqrsd'
import { createApp } from '../../app.js'
import { loadEnv } from '../../config/env.js'
import { createContainer } from '../../container.js'
import type { Database } from '../../db/client.js'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import type { EmailJobPayload } from '../../jobs/schemas.js'
import { radicadoYear } from '../../core/pqrsd/radicado.js'
import { createAuth } from '../auth/auth.js'
import { createPqrsdRepository } from './pqrsd.repository.js'
import { createPqrsdService } from './pqrsd-public.service.js'

let tempDir: string | null = null

async function uploadDir(): Promise<string> {
  tempDir ??= await mkdtemp(join(tmpdir(), 'cpgmae-pqrsd-'))
  return tempDir
}

afterEach(async () => {
  if (tempDir !== null) await rm(tempDir, { recursive: true, force: true })
  tempDir = null
})

function pdf(): Buffer {
  return Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n')
}

function png(): Buffer {
  return Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  )
}

function createTestEnv() {
  return loadEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_VERSION: 'test',
    DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
    BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
    BETTER_AUTH_URL: 'http://localhost:3001',
    BETTER_AUTH_TRUSTED_ORIGINS: 'http://localhost:3000',
    APP_PUBLIC_URL: 'http://localhost:3000',
  })
}

function transactionDatabase(
  db: Parameters<Parameters<typeof withRollbackTransaction>[0]>[0],
): Database {
  return {
    db,
    pool: {} as Pool,
    checkHealth: () => Promise.resolve({ latencyMs: 1 }),
    close: () => Promise.resolve(),
  }
}

function createTestApp(
  db: Parameters<Parameters<typeof withRollbackTransaction>[0]>[0],
  dir: string,
  emails: EmailJobPayload[],
) {
  const env = createTestEnv()
  const logger = pino({ level: 'silent' })
  const auth = createAuth(env, db, logger, { allowSignUp: false, useTransactions: false })
  const pqrsdService = createPqrsdService({
    repository: createPqrsdRepository(db),
    jobQueue: {
      enqueueEmail: (payload) => {
        emails.push(payload)
        return Promise.resolve()
      },
    },
    logger,
    uploadDir: dir,
    siteUrl: env.APP_PUBLIC_URL,
  })
  const jobQueue = {
    enqueueEmail: (payload: EmailJobPayload) => {
      emails.push(payload)
      return Promise.resolve()
    },
    enqueueContentRevalidation: () => Promise.resolve(),
    close: () => Promise.resolve(),
  }
  const container = createContainer(env, {
    auth,
    database: transactionDatabase(db),
    jobQueue,
    pqrsdService,
  })
  return { app: createApp(container), env }
}

async function csrfHeaders(
  app: ReturnType<typeof createTestApp>['app'],
  env: ReturnType<typeof createTestApp>['env'],
) {
  const response = await request(app).get('/api/v1/security/csrf')
  const setCookie = response.headers['set-cookie']
  const cookieHeader = Array.isArray(setCookie) ? setCookie.join(';') : String(setCookie)
  const cookie = cookieHeader.split(';')[0] ?? ''
  return {
    Origin: env.BETTER_AUTH_URL,
    Cookie: cookie,
    'x-csrf-token': (response.body as { data: { token: string } }).data.token,
  }
}

function identification() {
  return {
    type: 'peticion',
    isAnonymous: 'false',
    requesterName: 'Ana Pérez',
    requesterDocumentType: 'CC',
    requesterDocumentNumber: '1000000000',
    requesterEmail: 'ana-pqrsd@example.test',
    requesterPhone: '+57 300 000 0000',
    requesterAddress: 'Calle 1 # 2-3',
    subject: 'Solicitud de información institucional',
    body: 'Solicito conocer el avance del programa institucional y sus indicadores.',
    consent: 'true',
  }
}

describe('PQRSD público', () => {
  it('radica, consulta y descarga adjuntos con radicado y código', async () => {
    const dir = await uploadDir()
    await withRollbackTransaction(async (db) => {
      const emails: EmailJobPayload[] = []
      const { app, env } = createTestApp(db, dir, emails)
      const security = await csrfHeaders(app, env)

      const created = await request(app)
        .post('/api/v1/pqrsd')
        .set(security)
        .field(identification())
        .attach('attachments', pdf(), 'soporte.pdf')
        .attach('attachments', png(), 'foto.png')

      expect(created.status).toBe(201)
      const receipt = pqrsdReceiptResponseSchema.parse(created.body).data
      expect(receipt.radicado).toMatch(/^PQRSD-\d{4}-\d{6}$/)
      expect(receipt.consultCode).toHaveLength(16)
      expect(new Date(receipt.dueAt).getTime()).toBeGreaterThan(Date.now())

      const [row] = await db
        .select()
        .from(schema.pqrsdRequests)
        .where(eq(schema.pqrsdRequests.radicado, receipt.radicado))
      expect(row?.requesterEmail).toBe('ana-pqrsd@example.test')
      expect(row?.status).toBe('radicada')
      expect(emails).toHaveLength(1)
      expect(emails[0]).toMatchObject({
        template: 'pqrsd.received',
        to: 'ana-pqrsd@example.test',
        data: {
          radicado: receipt.radicado,
          consultCode: receipt.consultCode,
        },
      })

      const [media] = await db
        .select({ visibility: schema.media.visibility, storageKey: schema.media.storageKey })
        .from(schema.media)
        .where(eq(schema.media.originalName, 'soporte.pdf'))
      expect(media?.visibility).toBe('private')
      expect(media?.storageKey.startsWith('pqrsd/')).toBe(true)

      const lookup = await request(app)
        .get(`/api/v1/pqrsd/${receipt.radicado}`)
        .query({ code: receipt.consultCode })
      expect(lookup.status).toBe(200)
      const parsed = pqrsdPublicResponseSchema.parse(lookup.body).data
      expect(parsed.status).toBe('radicada')
      expect(parsed.messages[0]?.body).toContain('avance del programa')
      expect(parsed.attachments).toHaveLength(2)
      expect(parsed.history[0]?.toStatus).toBe('radicada')
      expect(JSON.stringify(lookup.body)).not.toContain('ana-pqrsd@example.test')
      expect(JSON.stringify(lookup.body)).not.toContain(receipt.consultCode)
      expect(JSON.stringify(lookup.body)).not.toContain('1000000000')

      const attachment = parsed.attachments.find((item) => item.originalName === 'soporte.pdf')
      if (attachment === undefined) throw new Error('Falta el adjunto.')

      const missingCode = await request(app).get(
        `/api/v1/pqrsd/${receipt.radicado}/attachments/${attachment.id}`,
      )
      expect(missingCode.status).toBe(404)

      const wrong = await request(app)
        .get(`/api/v1/pqrsd/${receipt.radicado}`)
        .query({ code: 'CODIGOINCORRECTO0' })
      expect(wrong.status).toBe(404)
      expect(errorResponseSchema.parse(wrong.body).error.message).toBe('No se encontró la PQRSD.')

      const download = await request(app)
        .get(`/api/v1/pqrsd/${receipt.radicado}/attachments/${attachment.id}`)
        .query({ code: receipt.consultCode })
      expect(download.status).toBe(200)
      expect(download.headers['cache-control']).toBe('private, no-store')
      expect(download.headers['content-type']).toContain('application/pdf')
    })
  })

  it('no almacena datos personales en radicaciones anónimas ni encola acuse', async () => {
    const dir = await uploadDir()
    await withRollbackTransaction(async (db) => {
      const emails: EmailJobPayload[] = []
      const { app, env } = createTestApp(db, dir, emails)
      const security = await csrfHeaders(app, env)

      const response = await request(app).post('/api/v1/pqrsd').set(security).field({
        type: 'sugerencia',
        isAnonymous: 'true',
        subject: 'Sugerencia para el portal',
        body: 'Sugiero mejorar la información pública disponible en el portal.',
        consent: 'true',
      })

      expect(response.status).toBe(201)
      const receipt = pqrsdReceiptResponseSchema.parse(response.body).data
      const [row] = await db
        .select()
        .from(schema.pqrsdRequests)
        .where(eq(schema.pqrsdRequests.radicado, receipt.radicado))
      expect(row?.isAnonymous).toBe(true)
      expect(row?.requesterName).toBeNull()
      expect(row?.requesterEmail).toBeNull()
      expect(row?.requesterPhone).toBeNull()
      expect(emails).toHaveLength(0)

      const rejected = await request(app).post('/api/v1/pqrsd').set(security).field({
        type: 'sugerencia',
        isAnonymous: 'true',
        requesterEmail: 'filtrado@example.test',
        subject: 'Sugerencia para el portal',
        body: 'Sugiero mejorar la información pública disponible en el portal.',
        consent: 'true',
      })
      expect(rejected.status).toBe(400)
      expect(errorResponseSchema.parse(rejected.body).error.code).toBe('VALIDATION_ERROR')
    })
  })

  it('valida tipo, longitudes, consentimiento y datos obligatorios', async () => {
    const dir = await uploadDir()
    await withRollbackTransaction(async (db) => {
      const { app, env } = createTestApp(db, dir, [])
      const security = await csrfHeaders(app, env)

      const noName = await request(app)
        .post('/api/v1/pqrsd')
        .set(security)
        .field({ ...identification(), requesterName: '' })
      expect(noName.status).toBe(400)

      const noEmail = await request(app)
        .post('/api/v1/pqrsd')
        .set(security)
        .field({ ...identification(), requesterEmail: '' })
      expect(noEmail.status).toBe(400)

      const badType = await request(app)
        .post('/api/v1/pqrsd')
        .set(security)
        .field({ ...identification(), type: 'otro' })
      expect(badType.status).toBe(400)

      const shortBody = await request(app)
        .post('/api/v1/pqrsd')
        .set(security)
        .field({ ...identification(), body: 'Corto' })
      expect(shortBody.status).toBe(400)

      const noConsent = await request(app)
        .post('/api/v1/pqrsd')
        .set(security)
        .field({ ...identification(), consent: 'false' })
      expect(noConsent.status).toBe(400)

      const { app: freshApp, env: freshEnv } = createTestApp(db, dir, [])
      const freshSecurity = await csrfHeaders(freshApp, freshEnv)
      const tooMany = await request(freshApp)
        .post('/api/v1/pqrsd')
        .set(freshSecurity)
        .field(identification())
        .attach('attachments', pdf(), '1.pdf')
        .attach('attachments', pdf(), '2.pdf')
        .attach('attachments', pdf(), '3.pdf')
        .attach('attachments', pdf(), '4.pdf')
      expect(tooMany.status).toBe(400)
      expect(errorResponseSchema.parse(tooMany.body).error.code).toBe('VALIDATION_ERROR')

      const oversized = await request(freshApp)
        .post('/api/v1/pqrsd')
        .set(freshSecurity)
        .field(identification())
        .attach('attachments', Buffer.alloc(10 * 1024 * 1024 + 1), 'grande.pdf')
      expect(oversized.status).toBe(413)
      expect(errorResponseSchema.parse(oversized.body).error.code).toBe('PAYLOAD_TOO_LARGE')
    })
  })

  it('reconcilia la secuencia anual cuando está por debajo del mayor radicado existente', async () => {
    const dir = await uploadDir()
    await withRollbackTransaction(async (db) => {
      const { app, env } = createTestApp(db, dir, [])
      const security = await csrfHeaders(app, env)
      const year = radicadoYear(new Date())
      const prefix = `PQRSD-${year}-`

      await db.insert(schema.pqrsdRequests).values({
        radicado: `${prefix}000900`,
        consultCode: 'STALE00000000001',
        type: 'peticion',
        subject: 'Radicado previo existente',
        body: 'Radicado previo que obliga a reconciliar la secuencia anual.',
        dueAt: new Date(),
      })
      await db
        .insert(schema.pqrsdSequences)
        .values({ year, lastValue: 1 })
        .onConflictDoUpdate({
          target: schema.pqrsdSequences.year,
          set: { lastValue: 1 },
        })

      const response = await request(app).post('/api/v1/pqrsd').set(security).field(identification())

      expect(response.status).toBe(201)
      const receipt = pqrsdReceiptResponseSchema.parse(response.body).data
      expect(receipt.radicado).toBe(`${prefix}000901`)

      const [sequence] = await db
        .select({ lastValue: schema.pqrsdSequences.lastValue })
        .from(schema.pqrsdSequences)
        .where(eq(schema.pqrsdSequences.year, year))
      expect(sequence?.lastValue).toBe(901)
    })
  })

  it('mantiene la secuencia y expone respuesta pública sin notas internas', async () => {
    const dir = await uploadDir()
    await withRollbackTransaction(async (db) => {
      const { app, env } = createTestApp(db, dir, [])
      const security = await csrfHeaders(app, env)

      const first = await request(app).post('/api/v1/pqrsd').set(security).field(identification())
      const second = await request(app).post('/api/v1/pqrsd').set(security).field(identification())
      const firstReceipt = pqrsdReceiptResponseSchema.parse(first.body).data
      const secondReceipt = pqrsdReceiptResponseSchema.parse(second.body).data
      expect(Number(secondReceipt.radicado.slice(-6))).toBe(
        Number(firstReceipt.radicado.slice(-6)) + 1,
      )

      const [row] = await db
        .select({ id: schema.pqrsdRequests.id })
        .from(schema.pqrsdRequests)
        .where(eq(schema.pqrsdRequests.radicado, firstReceipt.radicado))
      if (row === undefined) throw new Error('Falta la PQRSD.')

      await db
        .update(schema.pqrsdRequests)
        .set({
          status: 'respondida',
          respondedAt: new Date(),
          dueAt: new Date('2026-01-01T00:00:00.000Z'),
          extensionReason: 'Nota interna que no debe exponerse.',
        })
        .where(eq(schema.pqrsdRequests.id, row.id))

      await db.insert(schema.pqrsdMessages).values([
        {
          requestId: row.id,
          direction: 'outbound',
          visibility: 'public',
          body: 'Respuesta pública para la ciudadanía.',
        },
        {
          requestId: row.id,
          direction: 'outbound',
          visibility: 'internal',
          body: 'Nota interna reservada.',
        },
      ])

      const lookup = await request(app)
        .get(`/api/v1/pqrsd/${firstReceipt.radicado}`)
        .query({ code: firstReceipt.consultCode })
      expect(lookup.status).toBe(200)
      const parsed = pqrsdPublicResponseSchema.parse(lookup.body).data
      expect(parsed.status).toBe('respondida')
      expect(parsed.response?.body).toBe('Respuesta pública para la ciudadanía.')
      expect(JSON.stringify(lookup.body)).not.toContain('Nota interna reservada.')
      expect(JSON.stringify(lookup.body)).not.toContain('Nota interna que no debe exponerse.')
    })
  })
})
