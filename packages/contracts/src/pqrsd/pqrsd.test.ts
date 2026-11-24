import { describe, expect, it } from 'vitest'
import {
  pqrsdAdminAssigneeListResponseSchema,
  pqrsdAdminExportQuerySchema,
  pqrsdAdminListQuerySchema,
  pqrsdAssignInputSchema,
  pqrsdExtensionInputSchema,
  pqrsdPublicResponseSchema,
  pqrsdReceiptResponseSchema,
  pqrsdSubmissionSchema,
} from './index.js'

function submission(overrides: Record<string, unknown> = {}) {
  return {
    type: 'peticion',
    isAnonymous: 'false',
    requesterName: 'Ana Pérez',
    requesterEmail: 'ana@example.test',
    subject: 'Solicitud de información',
    body: 'Solicito conocer el avance del programa institucional.',
    consent: 'true',
    ...overrides,
  }
}

describe('contratos PQRSD público', () => {
  it('normaliza los campos de multipart y acepta una radicación identificada', () => {
    const parsed = pqrsdSubmissionSchema.parse(submission())
    expect(parsed.isAnonymous).toBe(false)
    expect(parsed.consent).toBe(true)
    expect(parsed.requesterEmail).toBe('ana@example.test')
  })

  it('exige nombre y correo cuando no es anónima', () => {
    expect(() => pqrsdSubmissionSchema.parse(submission({ requesterName: '' }))).toThrow()
    expect(() => pqrsdSubmissionSchema.parse(submission({ requesterEmail: undefined }))).toThrow()
  })

  it('rechaza datos personales en una radicación anónima', () => {
    expect(() =>
      pqrsdSubmissionSchema.parse(submission({ isAnonymous: 'true', requesterName: 'Ana Pérez' })),
    ).toThrow()
    const parsed = pqrsdSubmissionSchema.parse(
      submission({
        isAnonymous: 'true',
        requesterName: '',
        requesterEmail: '',
      }),
    )
    expect(parsed.isAnonymous).toBe(true)
    expect(parsed.requesterName).toBeUndefined()
  })

  it('valida tipo, longitudes y consentimiento', () => {
    expect(() => pqrsdSubmissionSchema.parse(submission({ type: 'otro' }))).toThrow()
    expect(() => pqrsdSubmissionSchema.parse(submission({ subject: 'Cort' }))).toThrow()
    expect(() => pqrsdSubmissionSchema.parse(submission({ body: 'Muy corto' }))).toThrow()
    expect(() => pqrsdSubmissionSchema.parse(submission({ consent: 'false' }))).toThrow()
  })

  it('valida filtros administrativos y fechas de rango', () => {
    const list = pqrsdAdminListQuerySchema.parse({
      page: '1',
      pageSize: '20',
      status: 'asignada',
      type: 'queja',
      from: '2026-01-01',
      to: '2026-03-31',
    })
    expect(list.from).toBe('2026-01-01T00:00:00.000Z')
    expect(list.to).toBe('2026-03-31T23:59:59.999Z')
    expect(() => pqrsdAdminListQuerySchema.parse({ status: 'otro' })).toThrow()
    expect(pqrsdAdminExportQuerySchema.parse({ type: 'peticion' }).type).toBe('peticion')
  })

  it('valida la lista de responsables asignables', () => {
    const response = pqrsdAdminAssigneeListResponseSchema.parse({
      data: [
        {
          id: '00000000-0000-4000-8000-000000000001',
          name: 'Gestor PQRSD',
          email: 'gestor@example.test',
        },
      ],
      meta: {},
    })
    expect(response.data[0]?.email).toBe('gestor@example.test')
    expect(() =>
      pqrsdAdminAssigneeListResponseSchema.parse({
        data: [{ id: '00000000-0000-4000-8000-000000000001', name: 'Gestor' }],
        meta: {},
      }),
    ).toThrow()
  })

  it('exige un responsable y valida prórrogas', () => {
    expect(() => pqrsdAssignInputSchema.parse({})).toThrow()
    expect(() =>
      pqrsdAssignInputSchema.parse({
        assignedTo: '00000000-0000-4000-8000-000000000001',
        userId: '00000000-0000-4000-8000-000000000002',
      }),
    ).toThrow()
    expect(
      pqrsdAssignInputSchema.parse({ userId: '00000000-0000-4000-8000-000000000001' }).userId,
    ).toBe('00000000-0000-4000-8000-000000000001')
    expect(() =>
      pqrsdExtensionInputSchema.parse({ days: 16, reason: 'Razón suficientemente larga.' }),
    ).toThrow()
    expect(() => pqrsdExtensionInputSchema.parse({ days: 5, reason: 'Corta' })).toThrow()
  })

  it('valida el recibo y la consulta pública', () => {
    const receipt = pqrsdReceiptResponseSchema.parse({
      data: {
        radicado: 'PQRSD-2026-000001',
        consultCode: 'ABCDEFGHJKLMNPQR',
        dueAt: '2026-02-21T04:59:59.999Z',
        status: 'radicada',
      },
      meta: {},
    })
    expect(receipt.data.radicado).toBe('PQRSD-2026-000001')

    const lookup = pqrsdPublicResponseSchema.parse({
      data: {
        radicado: 'PQRSD-2026-000001',
        type: 'peticion',
        subject: 'Solicitud de información',
        status: 'radicada',
        receivedAt: '2026-02-01T13:00:00.000Z',
        dueAt: '2026-02-21T04:59:59.999Z',
        respondedAt: null,
        closedAt: null,
        response: null,
        messages: [],
        history: [],
        attachments: [],
      },
      meta: {},
    })
    expect(lookup.data.status).toBe('radicada')
  })
})
