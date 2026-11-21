import { describe, expect, it } from 'vitest'
import { assertPqrsdTransition, transitionPatch } from './pqrsd-admin.workflow.js'

describe('transiciones administrativas PQRSD', () => {
  it('permite las transiciones definidas', () => {
    expect(() => assertPqrsdTransition('radicada', 'asignada')).not.toThrow()
    expect(() => assertPqrsdTransition('asignada', 'en_tramite')).not.toThrow()
    expect(() => assertPqrsdTransition('en_tramite', 'respondida')).not.toThrow()
    expect(() => assertPqrsdTransition('vencida', 'cerrada')).not.toThrow()
    expect(() => assertPqrsdTransition('respondida', 'cerrada')).not.toThrow()
  })

  it('rechaza transiciones inválidas o desde una PQRSD cerrada', () => {
    expect(() => assertPqrsdTransition('radicada', 'respondida')).toThrow('No se puede cambiar')
    expect(() => assertPqrsdTransition('cerrada', 'en_tramite')).toThrow('No se puede cambiar')
    expect(() => assertPqrsdTransition('respondida', 'respondida')).toThrow()
  })

  it('construye el parche de estado con la fecha correspondiente', () => {
    const now = new Date('2026-02-10T13:00:00.000Z')
    expect(transitionPatch('respondida', now)).toEqual({ status: 'respondida', respondedAt: now })
    expect(transitionPatch('cerrada', now)).toEqual({ status: 'cerrada', closedAt: now })
    expect(transitionPatch('en_tramite', now)).toEqual({ status: 'en_tramite' })
  })
})
