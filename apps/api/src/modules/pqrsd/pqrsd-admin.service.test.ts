import type { Logger } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import type { EmailJobPayload } from '../../jobs/schemas.js'
import type { createPqrsdRepository } from './pqrsd.repository.js'
import { createPqrsdAdminService } from './pqrsd-admin.service.js'
import type { PqrsdAdminActor } from './pqrsd-admin.service.js'

type TestRow = {
  id: string
  radicado: string
  consultCode: string
  type: string
  isAnonymous: boolean
  requesterName: string | null
  requesterDocumentType: string | null
  requesterDocumentNumber: string | null
  requesterEmail: string | null
  requesterPhone: string | null
  requesterAddress: string | null
  responseChannel: string | null
  subject: string
  body: string
  status: string
  receivedAt: Date
  dueAt: Date
  extendedDueAt: Date | null
  extensionReason: string | null
  extensionCount: number
  respondedAt: Date | null
  closedAt: Date | null
  assignedTo: string | null
  assigneeName: string | null
  assignedAt: Date | string | null
  createdAt: Date
  updatedAt: Date
}

const NOW = new Date('2026-02-01T13:00:00.000Z')
const REQUEST_ID = '01900000-0000-7000-8000-000000000001'
const ACTOR_ID = '01900000-0000-7000-8000-000000000099'

function row(overrides: Partial<TestRow> = {}): TestRow {
  return {
    id: REQUEST_ID,
    radicado: 'PQRSD-2026-000001',
    consultCode: 'ABCDEFGHJKLMNPQR',
    type: 'peticion',
    isAnonymous: false,
    requesterName: 'Ana Pérez',
    requesterDocumentType: 'CC',
    requesterDocumentNumber: '1000000000',
    requesterEmail: 'ana@example.test',
    requesterPhone: '+57 300 000 0000',
    requesterAddress: 'Calle 1 # 2-3',
    responseChannel: 'email',
    subject: 'Solicitud de prueba',
    body: 'Cuerpo de la solicitud.',
    status: 'radicada',
    receivedAt: NOW,
    dueAt: new Date('2026-02-21T04:59:59.999Z'),
    extendedDueAt: null,
    extensionReason: null,
    extensionCount: 0,
    respondedAt: null,
    closedAt: null,
    assignedTo: null,
    assigneeName: null,
    assignedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function actor(): PqrsdAdminActor {
  return {
    userId: ACTOR_ID,
    userName: 'Gestor PQRSD',
    ipAddress: '127.0.0.1',
    userAgent: 'vitest',
    requestId: 'request-1',
  }
}

function repository(current: TestRow) {
  let value = current
  const messages: Record<string, unknown>[] = []
  const repo = {
    adminList: vi.fn(() =>
      Promise.resolve({
        rows: [
          value,
          row({
            id: '01900000-0000-7000-8000-000000000002',
            radicado: 'PQRSD-2026-000002',
            status: 'asignada',
            assignedTo: '01900000-0000-7000-8000-000000000010',
            assigneeName: 'Responsable',
            assignedAt: '2026-02-01T14:00:00.000Z' as unknown as Date,
            dueAt: new Date('2026-01-01T00:00:00.000Z'),
          }),
        ],
        total: 2,
      }),
    ),
    adminFindById: vi.fn((): Promise<TestRow | undefined> => Promise.resolve(value)),
    adminAssignees: vi.fn(() =>
      Promise.resolve([
        {
          id: '01900000-0000-7000-8000-000000000010',
          name: 'Responsable',
          email: 'responsable@example.test',
        },
      ]),
    ),
    findUserById: vi.fn(
      (): Promise<
        | {
            id: string
            name: string
            email: string
            isActive: boolean
          }
        | undefined
      > =>
        Promise.resolve({
          id: '01900000-0000-7000-8000-000000000010',
          name: 'Responsable',
          email: 'responsable@example.test',
          isActive: true,
        }),
    ),
    userPermissionKeys: vi.fn(() => Promise.resolve(['pqrsd:write'])),
    adminMessages: vi.fn(() => Promise.resolve(messages)),
    adminHistory: vi.fn(() =>
      Promise.resolve([
        {
          id: '01900000-0000-7000-8000-000000000020',
          fromStatus: null,
          toStatus: 'radicada',
          changedBy: null,
          reason: null,
          createdAt: NOW,
        },
      ]),
    ),
    adminAssignments: vi.fn(() =>
      Promise.resolve([
        {
          id: '01900000-0000-7000-8000-000000000030',
          assignedToId: '01900000-0000-7000-8000-000000000010',
          assignedToName: 'Responsable',
          assignedById: null,
          assignedByName: null,
          assignedAt: NOW,
          dueAt: NOW,
        },
      ]),
    ),
    adminAttachments: vi.fn(() =>
      Promise.resolve([
        {
          id: '01900000-0000-7000-8000-000000000040',
          originalName: 'soporte.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 100,
          visibility: 'internal',
          createdAt: NOW,
        },
      ]),
    ),
    findAdminAttachment: vi.fn(
      (): Promise<
        | {
            id: string
            storageKey: string
            originalName: string
            mimeType: string
          }
        | undefined
      > =>
        Promise.resolve({
          id: '01900000-0000-7000-8000-000000000040',
          storageKey: 'pqrsd/2026/02/soporte.pdf',
          originalName: 'soporte.pdf',
          mimeType: 'application/pdf',
        }),
    ),
    hasPublicResponse: vi.fn(() =>
      Promise.resolve(
        messages.some(
          (message) => message.visibility === 'public' && message.direction === 'outbound',
        ),
      ),
    ),
    assign: vi.fn((input: { changeStatus: boolean; toStatus: string; assignedTo: string }) => {
      value = {
        ...value,
        assignedTo: input.assignedTo,
        status: input.changeStatus ? input.toStatus : value.status,
      }
      return Promise.resolve({ id: '01900000-0000-7000-8000-000000000050' })
    }),
    addMessage: vi.fn(
      (input: {
        body: string
        visibility: string
        statusPatch: Record<string, unknown>
        direction: string
      }) => {
        value = { ...value, ...input.statusPatch }
        const message = {
          id: '01900000-0000-7000-8000-000000000060',
          direction: input.direction,
          visibility: input.visibility,
          authorUserId: ACTOR_ID,
          authorName: 'Gestor PQRSD',
          body: input.body,
          createdAt: NOW,
        }
        messages.push(message)
        return Promise.resolve(message)
      },
    ),
    changeStatus: vi.fn((input: { patch: Record<string, unknown>; toStatus: string }) => {
      value = { ...value, ...input.patch }
      return Promise.resolve()
    }),
    extend: vi.fn((input: { extendedDueAt: Date; extensionReason: string }) => {
      value = {
        ...value,
        extendedDueAt: input.extendedDueAt,
        extensionReason: input.extensionReason,
        extensionCount: 1,
      }
      return Promise.resolve()
    }),
    reportTotals: vi.fn(() =>
      Promise.resolve([
        { type: 'peticion', status: 'radicada', total: 2 },
        { type: 'queja', status: 'cerrada', total: 1 },
      ]),
    ),
    reportResponseDates: vi.fn(() =>
      Promise.resolve([
        {
          receivedAt: new Date('2026-02-02T13:00:00.000Z'),
          respondedAt: new Date('2026-02-10T13:00:00.000Z'),
        },
        { receivedAt: new Date('2026-02-02T13:00:00.000Z'), respondedAt: null },
      ]),
    ),
    reportOverdueCount: vi.fn(() => Promise.resolve(1)),
    upsertReport: vi.fn(() => Promise.resolve()),
    exportRows: vi.fn(() => Promise.resolve([value])),
  }
  return { repo, messages, current: () => value }
}

function service(
  fake: ReturnType<typeof repository>,
  overrides: {
    enqueueEmail?: (payload: EmailJobPayload) => Promise<void>
    warn?: (payload: unknown, message: string) => void
  } = {},
) {
  const audit = { record: vi.fn(() => Promise.resolve()) }
  const jobQueue = {
    enqueueEmail: overrides.enqueueEmail ?? vi.fn(() => Promise.resolve()),
  }
  const logger = {
    warn: overrides.warn ?? vi.fn(),
  } as unknown as Logger
  const admin = createPqrsdAdminService({
    repository: fake.repo as unknown as ReturnType<typeof createPqrsdRepository>,
    jobQueue,
    logger,
    audit,
    uploadDir: '/tmp/cpgmae-pqrsd-admin-unit',
    siteUrl: 'https://example.test',
    now: () => NOW,
  })
  return { admin, audit, jobQueue, logger }
}

describe('servicio PQRSD administrativo', () => {
  it('lista con filtros y mapea detalle completo sin mezclar notas internas', async () => {
    const fake = repository(
      row({
        status: 'asignada',
        assignedTo: '01900000-0000-7000-8000-000000000010',
        assigneeName: 'Responsable',
        assignedAt: '2026-02-01T14:00:00.000Z' as unknown as Date,
        dueAt: new Date('2026-01-01T00:00:00.000Z'),
        extendedDueAt: new Date('2026-01-15T00:00:00.000Z'),
      }),
    )
    const { admin } = service(fake)

    const list = await admin.list({
      page: 2,
      pageSize: 10,
      status: 'asignada',
      type: 'peticion',
      assignedTo: '01900000-0000-7000-8000-000000000010',
      dueBefore: '2026-03-02T00:00:00.000Z',
      from: '2026-01-01T00:00:00.000Z',
      to: '2026-02-01T00:00:00.000Z',
      q: 'PQRSD',
    })
    expect(fake.repo.adminList).toHaveBeenCalledWith(
      expect.objectContaining({ offset: 10, limit: 10, q: 'PQRSD' }),
    )
    expect(list.items).toHaveLength(2)
    expect(list.items[0]?.effectiveStatus).toBe('vencida')
    expect(list.items[0]?.extendedDueAt).toBe('2026-01-15T00:00:00.000Z')
    expect(list.items[1]?.assignedTo).toEqual({
      id: '01900000-0000-7000-8000-000000000010',
      name: 'Responsable',
    })
    expect(list.meta).toMatchObject({ page: 2, pageSize: 10, total: 2, totalPages: 1 })

    const detail = await admin.getById(REQUEST_ID)
    expect(detail.requesterEmail).toBe('ana@example.test')
    expect(detail.history[0]?.toStatus).toBe('radicada')
    expect(detail.assignments[0]?.assignedBy).toBeNull()
    expect(detail.attachments[0]?.visibility).toBe('internal')
    expect(detail.messages).toEqual([])
  })

  it('lista responsables activos con permiso de gestión', async () => {
    const fake = repository(row())
    const { admin } = service(fake)

    const assignees = await admin.assignees()
    expect(assignees).toEqual([
      {
        id: '01900000-0000-7000-8000-000000000010',
        name: 'Responsable',
        email: 'responsable@example.test',
      },
    ])
    expect(fake.repo.adminAssignees).toHaveBeenCalledTimes(1)
  })

  it('asigna solo responsables activos y con permiso', async () => {
    const fake = repository(row())
    const { admin, audit } = service(fake)

    const detail = await admin.assign(REQUEST_ID, { assignedTo: ACTOR_ID }, actor())
    expect(detail.status).toBe('asignada')
    expect(fake.repo.assign).toHaveBeenCalledWith(
      expect.objectContaining({ changeStatus: true, toStatus: 'asignada' }),
    )
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'pqrsd.assigned' }))

    fake.repo.findUserById.mockResolvedValueOnce({
      id: ACTOR_ID,
      name: 'Inactivo',
      email: 'inactivo@example.test',
      isActive: false,
    })
    await expect(admin.assign(REQUEST_ID, { assignedTo: ACTOR_ID }, actor())).rejects.toMatchObject(
      { code: 'CONFLICT' },
    )

    fake.repo.userPermissionKeys.mockResolvedValueOnce(['pqrsd:read'])
    await expect(admin.assign(REQUEST_ID, { assignedTo: ACTOR_ID }, actor())).rejects.toMatchObject(
      { code: 'CONFLICT' },
    )

    fake.repo.findUserById.mockResolvedValueOnce(undefined)
    await expect(admin.assign(REQUEST_ID, { userId: ACTOR_ID }, actor())).rejects.toMatchObject({
      code: 'CONFLICT',
    })

    fake.repo.findUserById.mockResolvedValueOnce({
      id: ACTOR_ID,
      name: 'Activo',
      email: 'activo@example.test',
      isActive: true,
    })
    await expect(admin.assign(REQUEST_ID, {}, actor())).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    })

    fake.repo.adminFindById.mockResolvedValueOnce(undefined)
    await expect(admin.assign(REQUEST_ID, { assignedTo: ACTOR_ID }, actor())).rejects.toMatchObject(
      { code: 'NOT_FOUND' },
    )

    fake.repo.adminFindById.mockResolvedValueOnce(row({ status: 'cerrada' }))
    await expect(admin.assign(REQUEST_ID, { assignedTo: ACTOR_ID }, actor())).rejects.toMatchObject(
      { code: 'CONFLICT' },
    )
  })

  it('responde, guarda notas internas y evita correos duplicados', async () => {
    const fake = repository(row({ status: 'asignada' }))
    const { admin, audit, jobQueue } = service(fake)

    await admin.createMessage(REQUEST_ID, { visibility: 'public', body: 'Respuesta.' }, actor())
    expect(fake.current().status).toBe('respondida')
    expect(jobQueue.enqueueEmail).toHaveBeenCalledWith(
      expect.objectContaining({ template: 'pqrsd.response', to: 'ana@example.test' }),
    )
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'pqrsd.message_created' }),
    )

    await admin.createMessage(REQUEST_ID, { visibility: 'internal', body: 'Nota.' }, actor())
    expect(fake.current().status).toBe('respondida')
    expect(jobQueue.enqueueEmail).toHaveBeenCalledTimes(1)

    await expect(
      admin.createMessage(REQUEST_ID, { visibility: 'public', body: 'Otra respuesta.' }, actor()),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'La PQRSD ya tiene una respuesta pública registrada.',
    })
    expect(jobQueue.enqueueEmail).toHaveBeenCalledTimes(1)
    expect(fake.repo.addMessage).toHaveBeenCalledTimes(2)

    fake.repo.adminFindById.mockResolvedValueOnce(row({ status: 'cerrada' }))
    await expect(
      admin.createMessage(REQUEST_ID, { visibility: 'internal', body: 'X' }, actor()),
    ).rejects.toMatchObject({ code: 'CONFLICT' })

    fake.repo.adminFindById.mockResolvedValueOnce(row({ status: 'radicada' }))
    await expect(
      admin.createMessage(REQUEST_ID, { visibility: 'public', body: 'X' }, actor()),
    ).rejects.toMatchObject({ code: 'CONFLICT' })

    fake.repo.adminFindById.mockResolvedValueOnce(undefined)
    await expect(
      admin.createMessage(REQUEST_ID, { visibility: 'public', body: 'X' }, actor()),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('cambia estados con reglas de cierre y respuesta pública', async () => {
    const fake = repository(row({ status: 'asignada' }))
    const { admin, audit } = service(fake)

    await admin.changeStatus(REQUEST_ID, { status: 'en_tramite' }, actor())
    expect(fake.current().status).toBe('en_tramite')
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'pqrsd.status_changed' }),
    )

    fake.repo.hasPublicResponse.mockResolvedValueOnce(false)
    await expect(
      admin.changeStatus(REQUEST_ID, { status: 'respondida' }, actor()),
    ).rejects.toMatchObject({ code: 'CONFLICT' })

    fake.repo.hasPublicResponse.mockResolvedValueOnce(false)
    fake.repo.adminFindById.mockResolvedValueOnce(row({ status: 'vencida' }))
    await expect(
      admin.changeStatus(REQUEST_ID, { status: 'cerrada' }, actor()),
    ).rejects.toMatchObject({ code: 'CONFLICT' })

    fake.repo.adminFindById.mockResolvedValueOnce(row({ status: 'radicada' }))
    await expect(
      admin.changeStatus(REQUEST_ID, { status: 'asignada' }, actor()),
    ).rejects.toMatchObject({ code: 'CONFLICT' })

    fake.repo.adminFindById.mockResolvedValueOnce(row({ status: 'radicada' }))
    fake.repo.hasPublicResponse.mockResolvedValueOnce(true)
    await expect(
      admin.changeStatus(REQUEST_ID, { status: 'respondida' }, actor()),
    ).rejects.toMatchObject({ code: 'CONFLICT' })

    fake.repo.adminFindById.mockResolvedValueOnce(undefined)
    await expect(
      admin.changeStatus(REQUEST_ID, { status: 'en_tramite' }, actor()),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('aplica prórrogas dentro del límite y controla duplicados y vencimientos', async () => {
    const fake = repository(
      row({ type: 'solicitud_informacion', dueAt: new Date('2026-02-21T04:59:59.999Z') }),
    )
    const warn = vi.fn()
    const enqueueEmail = vi.fn(() => Promise.reject(new Error('cola caída')))
    const { admin, audit, jobQueue } = service(fake, {
      enqueueEmail,
      warn,
    })

    const detail = await admin.extend(
      REQUEST_ID,
      { days: 5, reason: 'Ampliación justificada del plazo legal.' },
      actor(),
    )
    expect(detail.extensionCount).toBe(1)
    expect(jobQueue.enqueueEmail).toHaveBeenCalledWith(
      expect.objectContaining({ template: 'pqrsd.extension' }),
    )
    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ template: 'pqrsd.extension' }),
      'pqrsd_email_enqueue_failed',
    )
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'pqrsd.extended' }))

    await expect(
      admin.extend(REQUEST_ID, { days: 1, reason: 'Segunda prórroga no permitida.' }, actor()),
    ).rejects.toMatchObject({ code: 'CONFLICT' })

    fake.repo.adminFindById.mockResolvedValueOnce(
      row({ status: 'respondida', dueAt: new Date('2026-02-21T04:59:59.999Z') }),
    )
    await expect(
      admin.extend(REQUEST_ID, { days: 1, reason: 'Prórroga no válida.' }, actor()),
    ).rejects.toMatchObject({ code: 'CONFLICT' })

    fake.repo.adminFindById.mockResolvedValueOnce(
      row({ dueAt: new Date('2026-01-01T00:00:00.000Z') }),
    )
    await expect(
      admin.extend(REQUEST_ID, { days: 1, reason: 'Prórroga vencida.' }, actor()),
    ).rejects.toMatchObject({ code: 'CONFLICT' })

    fake.repo.adminFindById.mockResolvedValueOnce(row())
    await expect(
      admin.extend(REQUEST_ID, { days: 9, reason: 'Prórroga demasiado extensa.' }, actor()),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })

    fake.repo.adminFindById.mockResolvedValueOnce(undefined)
    await expect(
      admin.extend(REQUEST_ID, { days: 1, reason: 'Prórroga sin PQRSD.' }, actor()),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('genera reportes, snapshots y CSV con límite de filas', async () => {
    const fake = repository(row())
    const { admin, audit } = service(fake)

    const report = await admin.report({ period: '2026-Q1' })
    expect(report.totals).toMatchObject({
      total: 3,
      overdue: 1,
      byType: { peticion: 2, queja: 1 },
      byStatus: { radicada: 2, cerrada: 1 },
    })
    expect(report.averageBusinessDays).toBe(6)
    expect(fake.repo.upsertReport).toHaveBeenCalledWith('2026-Q1', report.totals)

    await expect(
      admin.report({ from: '2026-02-02T00:00:00.000Z', to: '2026-02-01T00:00:00.000Z' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })

    fake.repo.reportResponseDates.mockResolvedValueOnce([])
    const noAverage = await admin.report({})
    expect(noAverage.averageBusinessDays).toBeNull()

    const exported = await admin.exportCsv({}, actor())
    expect(exported.csv.startsWith('\uFEFF')).toBe(true)
    expect(exported.csv).toContain('radicado,tipo,estado')
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'pqrsd.exported' }))

    fake.repo.exportRows.mockResolvedValueOnce(Array.from({ length: 10_001 }, () => fake.current()))
    await expect(admin.exportCsv({}, actor())).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    })
  })

  it('descarga adjuntos administrativos o responde 404', async () => {
    const fake = repository(row())
    const { admin } = service(fake)

    const file = await admin.downloadAttachment(REQUEST_ID, 'attachment')
    expect(file.path).toContain('pqrsd/2026/02/soporte.pdf')
    expect(file.downloadName).toBe('soporte.pdf')

    fake.repo.findAdminAttachment.mockResolvedValueOnce(undefined)
    await expect(admin.downloadAttachment(REQUEST_ID, 'missing')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
  })
})
