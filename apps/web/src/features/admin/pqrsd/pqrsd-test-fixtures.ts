import type { PqrsdAdminDetail, PqrsdAdminMessage } from '@cpgmae/contracts/pqrsd'

export const PQRSD_ID = '123e4567-e89b-42d3-a456-426614174000'
export const ASSIGNEE_ID = '223e4567-e89b-42d3-a456-426614174000'

export function publicMessage(overrides: Partial<PqrsdAdminMessage> = {}): PqrsdAdminMessage {
  return {
    id: '323e4567-e89b-42d3-a456-426614174000',
    direction: 'outbound',
    visibility: 'public',
    authorUserId: '423e4567-e89b-42d3-a456-426614174000',
    authorName: 'Gestor PQRSD',
    body: 'Respuesta pública registrada.',
    createdAt: '2026-11-20T15:00:00.000Z',
    ...overrides,
  }
}

export function pqrsdDetail(overrides: Partial<PqrsdAdminDetail> = {}): PqrsdAdminDetail {
  return {
    id: PQRSD_ID,
    radicado: 'PQRSD-2026-000123',
    type: 'peticion',
    subject: 'Solicitud de información sobre el programa',
    status: 'asignada',
    effectiveStatus: 'asignada',
    isAnonymous: false,
    assignedToId: ASSIGNEE_ID,
    assignedTo: { id: ASSIGNEE_ID, name: 'Responsable' },
    assignedAt: '2026-11-19T15:00:00.000Z',
    receivedAt: '2026-11-18T15:00:00.000Z',
    dueAt: '2026-12-10T04:59:59.999Z',
    extendedDueAt: null,
    effectiveDueAt: '2026-12-10T04:59:59.999Z',
    respondedAt: null,
    closedAt: null,
    extensionCount: 0,
    createdAt: '2026-11-18T15:00:00.000Z',
    updatedAt: '2026-11-19T15:00:00.000Z',
    requesterName: 'Ana Pérez',
    requesterDocumentType: 'CC',
    requesterDocumentNumber: '1000000000',
    requesterEmail: 'ana@example.test',
    requesterPhone: '3000000000',
    requesterAddress: 'Calle 1 # 2-3',
    responseChannel: 'email',
    body: 'Solicito conocer el avance del programa institucional.',
    extensionReason: null,
    messages: [],
    history: [],
    assignments: [],
    attachments: [],
    ...overrides,
  }
}
