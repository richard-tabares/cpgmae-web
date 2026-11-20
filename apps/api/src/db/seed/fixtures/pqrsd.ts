import type * as schema from '../../schema/index.js'
import { fixtureIds as ids } from './ids.js'

export const PQRSD_REQUEST_FIXTURES: (typeof schema.pqrsdRequests.$inferInsert)[] = [
  {
    id: ids.pqrsdRequest,
    radicado: 'PQRSD-2026-000001',
    consultCode: 'FX7K2M9Q4T1A',
    type: 'peticion',
    isAnonymous: false,
    requesterName: 'Ciudadanía de prueba',
    requesterDocumentType: 'CC',
    requesterDocumentNumber: '1000000000',
    requesterEmail: 'pqrsd@example.test',
    requesterPhone: '+57 300 000 0000',
    requesterAddress: 'Calle 1 # 2-3',
    responseChannel: 'email',
    subject: 'Solicitud de información',
    body: 'Solicito información sobre los programas institucionales.',
    status: 'asignada',
    receivedAt: new Date('2026-02-01T13:00:00.000Z'),
    dueAt: new Date('2026-02-20T23:59:59.000Z'),
    respondedAt: null,
    closedAt: null,
    assignedTo: ids.user,
  },
]

export const PQRSD_MESSAGE_FIXTURES: (typeof schema.pqrsdMessages.$inferInsert)[] = [
  {
    id: ids.pqrsdMessage,
    requestId: ids.pqrsdRequest,
    direction: 'outbound',
    authorUserId: ids.user,
    authorName: 'Administrador de desarrollo',
    body: 'Hemos recibido su solicitud y la estamos gestionando.',
  },
]

export const PQRSD_ATTACHMENT_FIXTURES: (typeof schema.pqrsdAttachments.$inferInsert)[] = [
  {
    id: ids.pqrsdAttachment,
    requestId: ids.pqrsdRequest,
    messageId: ids.pqrsdMessage,
    mediaId: ids.media.documentV2,
  },
]

export const PQRSD_STATUS_HISTORY_FIXTURES: (typeof schema.pqrsdStatusHistory.$inferInsert)[] = [
  {
    id: ids.pqrsdStatusHistory,
    requestId: ids.pqrsdRequest,
    fromStatus: 'radicada',
    toStatus: 'asignada',
    changedBy: ids.user,
    reason: 'Asignación al responsable.',
  },
]

export const PQRSD_ASSIGNMENT_FIXTURES: (typeof schema.pqrsdAssignments.$inferInsert)[] = [
  {
    id: ids.pqrsdAssignment,
    requestId: ids.pqrsdRequest,
    assignedTo: ids.user,
    assignedBy: ids.user,
    assignedAt: new Date('2026-02-01T14:00:00.000Z'),
    dueAt: new Date('2026-02-20T23:59:59.000Z'),
  },
]

export const PQRSD_REPORT_FIXTURES: (typeof schema.pqrsdReports.$inferInsert)[] = [
  {
    id: ids.pqrsdReport,
    period: '2026-Q1',
    generatedAt: new Date('2026-03-31T23:59:59.000Z'),
    totals: { total: 1, radicadas: 1, cerradas: 0, vencidas: 0 },
  },
]
