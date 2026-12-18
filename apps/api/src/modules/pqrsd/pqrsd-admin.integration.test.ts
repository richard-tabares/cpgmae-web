import { eq, inArray } from 'drizzle-orm'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import pino from 'pino'
import type { Pool } from 'pg'
import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'
import { errorResponseSchema } from '@cpgmae/contracts/common'
import {
  pqrsdAdminAssigneeListResponseSchema,
  pqrsdAdminDetailResponseSchema,
  pqrsdAdminListResponseSchema,
  pqrsdPublicResponseSchema,
  pqrsdReportResponseSchema,
} from '@cpgmae/contracts/pqrsd'
import { createApp } from '../../app.js'
import { loadEnv } from '../../config/env.js'
import { createContainer } from '../../container.js'
import { addBusinessDays } from '../../core/pqrsd/business-days.js'
import type { Database } from '../../db/client.js'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import type { EmailJobPayload } from '../../jobs/schemas.js'
import { createAuditService } from '../auth/audit.js'
import { createAuth } from '../auth/auth.js'
import { createPqrsdAdminService } from './pqrsd-admin.service.js'
import { createPqrsdRepository } from './pqrsd.repository.js'

type TestDb = Parameters<Parameters<typeof withRollbackTransaction>[0]>[0]

const PASSWORD = 'contraseña-segura-123'
const BETTER_AUTH_SECRET = 'test-secret-with-at-least-thirty-two-characters'
let tempDir: string | null = null
let radicadoCounter = 0

async function uploadDir(): Promise<string> {
  tempDir ??= await mkdtemp(join(tmpdir(), 'cpgmae-pqrsd-admin-'))
  return tempDir
}

afterEach(async () => {
  if (tempDir !== null) await rm(tempDir, { recursive: true, force: true })
  tempDir = null
})

function createTestEnv() {
  return loadEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_VERSION: 'test',
    DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
    BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: 'http://localhost:3001',
    BETTER_AUTH_TRUSTED_ORIGINS: 'http://localhost:3000',
    APP_PUBLIC_URL: 'http://localhost:3000',
  })
}

function transactionDatabase(db: TestDb): Database {
  return {
    db,
    pool: {} as Pool,
    checkHealth: () => Promise.resolve({ latencyMs: 1 }),
    close: () => Promise.resolve(),
  }
}

function createTestApp(db: TestDb, dir: string, emails: EmailJobPayload[]) {
  const env = createTestEnv()
  const logger = pino({ level: 'silent' })
  const auth = createAuth(env, db, logger, { allowSignUp: false, useTransactions: false })
  const audit = createAuditService({ db, logger })
  const jobQueue = {
    enqueueEmail: (payload: EmailJobPayload) => {
      emails.push(payload)
      return Promise.resolve()
    },
    enqueueContentRevalidation: () => Promise.resolve(),
    close: () => Promise.resolve(),
  }
  const pqrsdAdminService = createPqrsdAdminService({
    repository: createPqrsdRepository(db),
    jobQueue,
    logger,
    audit,
    uploadDir: dir,
    siteUrl: env.APP_PUBLIC_URL,
  })
  const container = createContainer(env, {
    auth,
    database: transactionDatabase(db),
    jobQueue,
    pqrsdAdminService,
  })
  return { app: createApp(container), env, logger }
}

async function createRole(db: TestDb, slug: string, permissionKeys: string[]): Promise<string> {
  const [role] = await db
    .insert(schema.roles)
    .values({ slug, name: slug, isSystem: false })
    .returning({ id: schema.roles.id })
  if (role === undefined) throw new Error('No se creó el rol.')

  const permissions = await db
    .select({ id: schema.permissions.id, key: schema.permissions.key })
    .from(schema.permissions)
    .where(inArray(schema.permissions.key, permissionKeys))
  if (permissions.length !== permissionKeys.length) throw new Error('Faltan permisos.')

  await db
    .insert(schema.rolePermissions)
    .values(permissions.map((permission) => ({ roleId: role.id, permissionId: permission.id })))
  return role.id
}

async function createDirectUser(
  db: TestDb,
  name: string,
  email: string,
  roleId: string,
  isActive = true,
): Promise<string> {
  const [user] = await db
    .insert(schema.users)
    .values({ name, email, isActive })
    .returning({ id: schema.users.id })
  if (user === undefined) throw new Error('No se creó el usuario.')
  await db.insert(schema.userRoles).values({ userId: user.id, roleId })
  return user.id
}

async function signIn(
  db: TestDb,
  app: ReturnType<typeof createTestApp>['app'],
  env: ReturnType<typeof createTestApp>['env'],
  logger: ReturnType<typeof createTestApp>['logger'],
  email: string,
  permissionKeys: string[],
) {
  const roleId = await createRole(
    db,
    `pqrsd-${email.split('@')[0]?.replaceAll(/[^a-z0-9]/g, '') ?? 'role'}`,
    permissionKeys,
  )
  const bootstrap = createAuth(env, db, logger, { allowSignUp: true, useTransactions: false })
  const signUp = await bootstrap.api.signUpEmail({
    body: { name: 'Gestor PQRSD', email, password: PASSWORD },
  })
  await db.insert(schema.userRoles).values({ userId: signUp.user.id, roleId })

  const agent = request.agent(app)
  const response = await agent
    .post('/api/auth/sign-in/email')
    .set('Origin', env.BETTER_AUTH_URL)
    .send({ email, password: PASSWORD })
  expect(response.status).toBe(200)

  const csrfResponse = await agent.get('/api/v1/security/csrf')
  const csrfToken = (csrfResponse.body as { data: { token: string } }).data.token
  const securityHeaders = {
    Origin: env.BETTER_AUTH_URL,
    'x-csrf-token': csrfToken,
  }

  return {
    agent: {
      get: (path: string) => agent.get(path),
      post: (path: string) => agent.post(path).set(securityHeaders),
    },
    userId: signUp.user.id,
  }
}

let requestCounter = 0

async function insertRequest(
  db: TestDb,
  overrides: Partial<typeof schema.pqrsdRequests.$inferInsert> = {},
) {
  requestCounter += 1
  radicadoCounter += 1
  const seq = String(800000 + requestCounter).padStart(6, '0')
  const [row] = await db
    .insert(schema.pqrsdRequests)
    .values({
      radicado: `PQRSD-2026-${seq}`,
      consultCode: `ADMIN${String(requestCounter).padStart(11, '0')}`,
      type: 'peticion',
      isAnonymous: false,
      requesterName: 'Ciudadanía administrativa',
      requesterDocumentType: 'CC',
      requesterDocumentNumber: `90${String(radicadoCounter).padStart(8, '0')}`,
      requesterEmail: `pqrsd-admin-${radicadoCounter}@example.test`,
      requesterPhone: '+57 300 000 0000',
      requesterAddress: 'Calle 1 # 2-3',
      responseChannel: 'email',
      subject: 'Solicitud administrativa de prueba',
      body: 'Cuerpo confidencial que no debe aparecer en la exportación CSV.',
      status: 'radicada',
      receivedAt: new Date(),
      dueAt: addBusinessDays(new Date(), 15),
      ...overrides,
    })
    .returning()
  if (row === undefined) throw new Error('No se creó la PQRSD.')
  return row
}

async function addAttachment(db: TestDb, dir: string, requestId: string) {
  const storageKey = `pqrsd/2026/11/admin-${requestCounter}.pdf`
  const absolutePath = join(dir, storageKey)
  await mkdir(dirname(absolutePath), { recursive: true })
  await writeFile(absolutePath, '%PDF-1.4\n%%EOF\n')

  const [media] = await db
    .insert(schema.media)
    .values({
      storageKey,
      originalName: 'soporte-admin.pdf',
      mimeType: 'application/pdf',
      extension: 'pdf',
      sizeBytes: 15,
      checksumSha256: 'a'.repeat(64),
      kind: 'document',
      visibility: 'private',
    })
    .returning({ id: schema.media.id })
  if (media === undefined) throw new Error('No se creó el medio.')

  const [attachment] = await db
    .insert(schema.pqrsdAttachments)
    .values({ requestId, mediaId: media.id, visibility: 'internal' })
    .returning({ id: schema.pqrsdAttachments.id })
  if (attachment === undefined) throw new Error('No se creó el adjunto.')
  return attachment.id
}

describe('PQRSD administrativo', () => {
  it('filtra la bandeja, asigna responsables y registra historial y auditoría', async () => {
    const dir = await uploadDir()
    await withRollbackTransaction(async (db) => {
      const emails: EmailJobPayload[] = []
      const { app, env, logger } = createTestApp(db, dir, emails)
      const manager = await signIn(db, app, env, logger, 'manager-inbox@example.test', [
        'pqrsd:read',
        'pqrsd:write',
        'pqrsd:assign',
        'pqrsd:export',
      ])
      const writerRole = await createRole(db, 'pqrsd-writer', ['pqrsd:write'])
      const target = await createDirectUser(
        db,
        'Responsable Activo',
        'responsable@example.test',
        writerRole,
      )
      const inactiveRole = await createRole(db, 'pqrsd-inactive', ['pqrsd:write'])
      const inactive = await createDirectUser(
        db,
        'Responsable Inactivo',
        'inactivo@example.test',
        inactiveRole,
        false,
      )

      const pending = await insertRequest(db, {
        subject: 'Solicitud visible en bandeja',
        receivedAt: new Date('2026-11-01T13:00:00.000Z'),
        dueAt: addBusinessDays(new Date(), 10),
      })
      await insertRequest(db, {
        type: 'queja',
        status: 'en_tramite',
        assignedTo: target,
        subject: 'Queja asignada',
        dueAt: addBusinessDays(new Date(), 1),
      })
      await insertRequest(db, {
        status: 'respondida',
        respondedAt: new Date(),
        subject: 'Solicitud respondida',
      })

      const noSession = await request(app).get('/api/v1/admin/pqrsd')
      expect(noSession.status).toBe(401)

      const list = await manager.agent
        .get('/api/v1/admin/pqrsd')
        .query({ status: 'radicada', type: 'peticion', q: 'visible' })
      expect(list.status).toBe(200)
      const listed = pqrsdAdminListResponseSchema.parse(list.body)
      expect(listed.data.some((item) => item.id === pending.id)).toBe(true)
      expect(JSON.stringify(list.body)).not.toContain('pqrsd-admin-')

      const dueList = await manager.agent.get('/api/v1/admin/pqrsd').query({
        dueBefore: addBusinessDays(new Date(), 2).toISOString().slice(0, 10),
        from: '2026-10-01',
      })
      expect(pqrsdAdminListResponseSchema.parse(dueList.body).data).toHaveLength(1)

      const byAssignee = await manager.agent
        .get('/api/v1/admin/pqrsd')
        .query({ assignedTo: target })
      expect(
        pqrsdAdminListResponseSchema
          .parse(byAssignee.body)
          .data.every((item) => item.assignedToId === target),
      ).toBe(true)

      const assignees = await manager.agent.get('/api/v1/admin/pqrsd/assignees')
      expect(assignees.status).toBe(200)
      const candidates = pqrsdAdminAssigneeListResponseSchema.parse(assignees.body).data
      expect(candidates).toContainEqual({
        id: target,
        name: 'Responsable Activo',
        email: 'responsable@example.test',
      })
      expect(candidates.some((candidate) => candidate.id === inactive)).toBe(false)

      const assigned = await manager.agent
        .post(`/api/v1/admin/pqrsd/${pending.id}/assign`)
        .send({ assignedTo: target, reason: 'Asignación de prueba.' })
      expect(assigned.status, JSON.stringify(assigned.body)).toBe(200)
      const detail = pqrsdAdminDetailResponseSchema.parse(assigned.body).data
      expect(detail.status).toBe('asignada')
      expect(detail.assignedTo?.id).toBe(target)
      expect(detail.assignments).toHaveLength(1)
      expect(detail.history.at(-1)).toMatchObject({
        fromStatus: 'radicada',
        toStatus: 'asignada',
      })

      const [stored] = await db
        .select({ assignedTo: schema.pqrsdRequests.assignedTo })
        .from(schema.pqrsdRequests)
        .where(eq(schema.pqrsdRequests.id, pending.id))
      expect(stored?.assignedTo).toBe(target)

      const inactiveAssignment = await manager.agent
        .post(`/api/v1/admin/pqrsd/${pending.id}/assign`)
        .send({ assignedTo: inactive })
      expect(inactiveAssignment.status).toBe(409)
      expect(errorResponseSchema.parse(inactiveAssignment.body).error.code).toBe('CONFLICT')

      const auditRows = await db
        .select({ action: schema.auditLog.action })
        .from(schema.auditLog)
        .where(eq(schema.auditLog.entityId, pending.id))
      expect(auditRows.some((row) => row.action === 'pqrsd.assigned')).toBe(true)
    })
  })

  it('responde, guarda notas internas, cierra y notifica al ciudadano', async () => {
    const dir = await uploadDir()
    await withRollbackTransaction(async (db) => {
      const emails: EmailJobPayload[] = []
      const { app, env, logger } = createTestApp(db, dir, emails)
      const manager = await signIn(db, app, env, logger, 'manager-reply@example.test', [
        'pqrsd:read',
        'pqrsd:write',
        'pqrsd:assign',
        'pqrsd:export',
      ])

      const assigned = await insertRequest(db, {
        status: 'asignada',
        requesterName: 'Ana Respuesta',
        requesterEmail: 'ana-respuesta@example.test',
      })

      const reply = await manager.agent
        .post(`/api/v1/admin/pqrsd/${assigned.id}/messages`)
        .send({ visibility: 'public', body: 'Respuesta pública para la ciudadanía.' })
      expect(reply.status).toBe(200)
      const replied = pqrsdAdminDetailResponseSchema.parse(reply.body).data
      expect(replied.status).toBe('respondida')
      expect(replied.respondedAt).not.toBeNull()
      expect(replied.messages.at(-1)).toMatchObject({
        visibility: 'public',
        authorName: 'Gestor PQRSD',
      })
      expect(emails).toHaveLength(1)
      expect(emails[0]).toMatchObject({ template: 'pqrsd.response', to: assigned.requesterEmail })

      const publicLookup = await request(app)
        .get(`/api/v1/pqrsd/${assigned.radicado}`)
        .query({ code: assigned.consultCode })
      expect(publicLookup.status).toBe(200)
      const publicDetail = pqrsdPublicResponseSchema.parse(publicLookup.body).data
      expect(publicDetail.response?.body).toBe('Respuesta pública para la ciudadanía.')

      const duplicateReply = await manager.agent
        .post(`/api/v1/admin/pqrsd/${assigned.id}/messages`)
        .send({ visibility: 'public', body: 'Segunda respuesta pública no permitida.' })
      expect(duplicateReply.status).toBe(409)
      expect(errorResponseSchema.parse(duplicateReply.body).error).toMatchObject({
        code: 'CONFLICT',
        message: 'La PQRSD ya tiene una respuesta pública registrada.',
      })
      expect(emails).toHaveLength(1)

      const internal = await manager.agent
        .post(`/api/v1/admin/pqrsd/${assigned.id}/messages`)
        .send({ visibility: 'internal', body: 'Nota interna reservada.' })
      expect(internal.status).toBe(200)
      const withInternal = pqrsdAdminDetailResponseSchema.parse(internal.body).data
      expect(withInternal.status).toBe('respondida')
      expect(emails).toHaveLength(1)

      const publicAfterInternal = await request(app)
        .get(`/api/v1/pqrsd/${assigned.radicado}`)
        .query({ code: assigned.consultCode })
      expect(JSON.stringify(publicAfterInternal.body)).not.toContain('Nota interna reservada.')

      const closed = await manager.agent
        .post(`/api/v1/admin/pqrsd/${assigned.id}/status`)
        .send({ status: 'cerrada', reason: 'Respuesta entregada.' })
      expect(closed.status).toBe(200)
      const closedDetail = pqrsdAdminDetailResponseSchema.parse(closed.body).data
      expect(closedDetail.status).toBe('cerrada')
      expect(closedDetail.closedAt).not.toBeNull()

      const invalidTransition = await manager.agent
        .post(`/api/v1/admin/pqrsd/${assigned.id}/status`)
        .send({ status: 'en_tramite' })
      expect(invalidTransition.status).toBe(409)

      const messageOnClosed = await manager.agent
        .post(`/api/v1/admin/pqrsd/${assigned.id}/messages`)
        .send({ visibility: 'internal', body: 'Otra nota.' })
      expect(messageOnClosed.status).toBe(409)

      const withoutResponse = await insertRequest(db, { status: 'vencida' })
      const closeWithoutResponse = await manager.agent
        .post(`/api/v1/admin/pqrsd/${withoutResponse.id}/status`)
        .send({ status: 'cerrada' })
      expect(closeWithoutResponse.status).toBe(409)
      expect(errorResponseSchema.parse(closeWithoutResponse.body).error.message).toContain(
        'respuesta pública',
      )

      const radicada = await insertRequest(db)
      const invalidFromRadicada = await manager.agent
        .post(`/api/v1/admin/pqrsd/${radicada.id}/status`)
        .send({ status: 'respondida' })
      expect(invalidFromRadicada.status).toBe(409)
    })
  })

  it('aplica una única prórroga antes del vencimiento y dentro del máximo legal', async () => {
    const dir = await uploadDir()
    await withRollbackTransaction(async (db) => {
      const emails: EmailJobPayload[] = []
      const { app, env, logger } = createTestApp(db, dir, emails)
      const manager = await signIn(db, app, env, logger, 'manager-extension@example.test', [
        'pqrsd:read',
        'pqrsd:write',
        'pqrsd:assign',
        'pqrsd:export',
      ])

      const pending = await insertRequest(db, {
        dueAt: addBusinessDays(new Date(), 10),
        requesterEmail: 'prorroga@example.test',
      })

      const tooLong = await manager.agent
        .post(`/api/v1/admin/pqrsd/${pending.id}/extension`)
        .send({ days: 9, reason: 'Solicitud de prórroga con exceso de días.' })
      expect(tooLong.status).toBe(400)
      expect(errorResponseSchema.parse(tooLong.body).error.code).toBe('VALIDATION_ERROR')

      const extended = await manager.agent
        .post(`/api/v1/admin/pqrsd/${pending.id}/extension`)
        .send({ days: 8, reason: 'Ampliación justificada del plazo legal.' })
      expect(extended.status).toBe(200)
      const detail = pqrsdAdminDetailResponseSchema.parse(extended.body).data
      expect(detail.extensionCount).toBe(1)
      expect(new Date(detail.extendedDueAt ?? '').getTime()).toBeGreaterThan(
        new Date(detail.dueAt).getTime(),
      )
      expect(detail.history.at(-1)?.reason).toContain('Prórroga')
      expect(emails).toHaveLength(1)
      expect(emails[0]).toMatchObject({ template: 'pqrsd.extension', to: 'prorroga@example.test' })

      const publicLookup = await request(app)
        .get(`/api/v1/pqrsd/${pending.radicado}`)
        .query({ code: pending.consultCode })
      expect(pqrsdPublicResponseSchema.parse(publicLookup.body).data.dueAt).toBe(
        detail.extendedDueAt,
      )

      const twice = await manager.agent
        .post(`/api/v1/admin/pqrsd/${pending.id}/extension`)
        .send({ days: 1, reason: 'Segunda prórroga no permitida.' })
      expect(twice.status).toBe(409)

      const overdue = await insertRequest(db, {
        dueAt: new Date(Date.now() - 24 * 60 * 60 * 1_000),
      })
      const afterDue = await manager.agent
        .post(`/api/v1/admin/pqrsd/${overdue.id}/extension`)
        .send({ days: 1, reason: 'Prórroga posterior al vencimiento.' })
      expect(afterDue.status).toBe(409)
    })
  })

  it('genera reportes, conserva snapshot y exporta CSV sin datos reservados', async () => {
    const dir = await uploadDir()
    await withRollbackTransaction(async (db) => {
      const emails: EmailJobPayload[] = []
      const { app, env, logger } = createTestApp(db, dir, emails)
      const manager = await signIn(db, app, env, logger, 'manager-report@example.test', [
        'pqrsd:read',
        'pqrsd:write',
        'pqrsd:assign',
        'pqrsd:export',
      ])

      const pending = await insertRequest(db, {
        receivedAt: new Date('2026-02-01T13:00:00.000Z'),
        dueAt: new Date('2026-02-20T23:59:59.000Z'),
        body: 'Cuerpo reservado A.',
      })
      await insertRequest(db, {
        type: 'queja',
        status: 'cerrada',
        receivedAt: new Date('2026-02-02T13:00:00.000Z'),
        dueAt: new Date('2026-02-20T23:59:59.000Z'),
        respondedAt: new Date('2026-02-10T13:00:00.000Z'),
        closedAt: new Date('2026-02-11T13:00:00.000Z'),
        body: 'Cuerpo reservado B.',
      })
      await insertRequest(db, {
        type: 'queja',
        status: 'respondida',
        receivedAt: new Date('2026-02-03T13:00:00.000Z'),
        dueAt: new Date('2026-02-20T23:59:59.000Z'),
        respondedAt: new Date('2026-02-10T13:00:00.000Z'),
        body: 'Cuerpo reservado C.',
      })
      await db.insert(schema.pqrsdMessages).values({
        requestId: pending.id,
        direction: 'outbound',
        visibility: 'internal',
        body: 'Nota interna no exportable.',
      })

      const report = await manager.agent
        .get('/api/v1/admin/pqrsd/reports')
        .query({ period: '2026-Q1' })
      expect(report.status).toBe(200)
      const parsed = pqrsdReportResponseSchema.parse(report.body).data
      expect(parsed.totals.total).toBe(3)
      expect(parsed.totals.byType.peticion).toBe(1)
      expect(parsed.totals.byType.queja).toBe(2)
      expect(parsed.totals.byStatus.radicada).toBe(1)
      expect(parsed.totals.byStatus.cerrada).toBe(1)
      expect(parsed.totals.byStatus.respondida).toBe(1)
      expect(parsed.totals.overdue).toBe(1)
      expect(parsed.averageBusinessDays).not.toBeNull()

      const [snapshot] = await db
        .select({ totals: schema.pqrsdReports.totals })
        .from(schema.pqrsdReports)
        .where(eq(schema.pqrsdReports.period, '2026-Q1'))
      expect(snapshot?.totals).toMatchObject({ total: 3 })

      const exported = await manager.agent
        .get('/api/v1/admin/pqrsd/reports/export.csv')
        .query({ from: '2026-01-01', to: '2026-03-31' })
      expect(exported.status).toBe(200)
      expect(exported.headers['content-type']).toContain('text/csv')
      expect(exported.text.startsWith('\uFEFF')).toBe(true)
      expect(exported.text).toContain(
        'radicado,tipo,estado,asunto,recibido,vence,respondido,cerrado,responsable,canal,dias_habiles',
      )
      expect(exported.text).toContain(pending.radicado)
      expect(exported.text).not.toContain('Cuerpo reservado')
      expect(exported.text).not.toContain('Nota interna no exportable')
      expect(exported.text).not.toContain('pqrsd-admin-')

      const audits = await db
        .select({ action: schema.auditLog.action })
        .from(schema.auditLog)
        .where(eq(schema.auditLog.action, 'pqrsd.exported'))
      expect(audits).toHaveLength(1)
    })
  })

  it('protege la descarga administrativa y la exportación por permisos', async () => {
    const dir = await uploadDir()
    await withRollbackTransaction(async (db) => {
      const emails: EmailJobPayload[] = []
      const { app, env, logger } = createTestApp(db, dir, emails)
      const reader = await signIn(db, app, env, logger, 'reader-pqrsd@example.test', ['pqrsd:read'])
      const writerOnly = await signIn(db, app, env, logger, 'writer-pqrsd@example.test', [
        'pqrsd:write',
      ])

      const row = await insertRequest(db, { subject: 'Adjunto administrativo' })
      const attachmentId = await addAttachment(db, dir, row.id)

      const noSession = await request(app).get(
        `/api/v1/admin/pqrsd/${row.id}/attachments/${attachmentId}`,
      )
      expect(noSession.status).toBe(401)

      const download = await reader.agent.get(
        `/api/v1/admin/pqrsd/${row.id}/attachments/${attachmentId}`,
      )
      expect(download.status).toBe(200)
      expect(download.headers['cache-control']).toBe('private, no-store')
      expect(download.headers['content-type']).toContain('application/pdf')

      const forbidden = await writerOnly.agent.get(
        `/api/v1/admin/pqrsd/${row.id}/attachments/${attachmentId}`,
      )
      expect(forbidden.status).toBe(403)

      const exportForbidden = await reader.agent.get('/api/v1/admin/pqrsd/reports/export.csv')
      expect(exportForbidden.status).toBe(403)
    })
  })
})
