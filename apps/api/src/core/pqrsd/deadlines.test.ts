import { describe, expect, it } from 'vitest'
import {
  calculateDueAt,
  effectiveDueAt,
  effectivePqrsdStatus,
  maxExtensionBusinessDays,
} from './deadlines.js'

describe('plazos PQRSD', () => {
  it('asigna diez días hábiles a solicitudes de información y quince al resto', () => {
    const receivedAt = new Date('2026-02-01T13:00:00.000Z')
    expect(calculateDueAt('solicitud_informacion', receivedAt).toISOString()).toBe(
      '2026-02-14T04:59:59.999Z',
    )
    expect(calculateDueAt('peticion', receivedAt).toISOString()).toBe('2026-02-21T04:59:59.999Z')
    expect(calculateDueAt('sugerencia', receivedAt).toISOString()).toBe('2026-02-21T04:59:59.999Z')
  })

  it('calcula el plazo efectivo y el máximo de prórroga por tipo', () => {
    const dueAt = new Date('2026-02-21T04:59:59.999Z')
    const extendedDueAt = new Date('2026-03-02T04:59:59.999Z')
    expect(effectiveDueAt({ dueAt, extendedDueAt: null })).toBe(dueAt)
    expect(effectiveDueAt({ dueAt, extendedDueAt })).toBe(extendedDueAt)
    expect(maxExtensionBusinessDays('peticion')).toBe(8)
    expect(maxExtensionBusinessDays('solicitud_informacion')).toBe(5)
  })

  it('marca como vencida solo una PQRSD abierta', () => {
    const dueAt = new Date('2026-02-10T00:00:00.000Z')
    const now = new Date('2026-02-11T00:00:00.000Z')
    expect(effectivePqrsdStatus('radicada', dueAt, now)).toBe('vencida')
    expect(effectivePqrsdStatus('en_tramite', dueAt, now)).toBe('vencida')
    expect(effectivePqrsdStatus('respondida', dueAt, now)).toBe('respondida')
    expect(effectivePqrsdStatus('cerrada', dueAt, now)).toBe('cerrada')
  })
})
