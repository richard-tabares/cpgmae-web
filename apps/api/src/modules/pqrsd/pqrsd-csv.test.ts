import { describe, expect, it } from 'vitest'
import { PQRSD_CSV_BOM, renderPqrsdCsv } from './pqrsd-csv.js'

describe('CSV administrativo de PQRSD', () => {
  it('incluye BOM, encabezados en español y escapa celdas', () => {
    const csv = renderPqrsdCsv([
      {
        radicado: 'PQRSD-2026-000001',
        type: 'peticion',
        status: 'respondida',
        subject: 'Solicitud con "comillas", coma',
        receivedAt: new Date('2026-02-01T13:00:00.000Z'),
        dueAt: new Date('2026-02-21T04:59:59.999Z'),
        respondedAt: new Date('2026-02-10T13:00:00.000Z'),
        closedAt: null,
        assignee: 'Responsable',
        channel: 'email',
        businessDays: 6,
      },
    ])

    expect(csv.startsWith(PQRSD_CSV_BOM)).toBe(true)
    expect(csv).toContain(
      'radicado,tipo,estado,asunto,recibido,vence,respondido,cerrado,responsable,canal,dias_habiles',
    )
    expect(csv).toContain('"Solicitud con ""comillas"", coma"')
    expect(csv).toContain('2026-02-10T13:00:00.000Z')
    expect(csv).not.toContain('undefined')
  })
})
