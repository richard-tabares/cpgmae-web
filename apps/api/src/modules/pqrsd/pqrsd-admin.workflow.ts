import type { PqrsdStatus } from '@cpgmae/contracts/pqrsd'
import { AppError } from '../../http/errors/app-error.js'

export const ALLOWED_PQRSD_TRANSITIONS: Record<PqrsdStatus, readonly PqrsdStatus[]> = {
  radicada: ['asignada', 'en_tramite'],
  asignada: ['en_tramite', 'respondida'],
  en_tramite: ['respondida'],
  vencida: ['respondida', 'cerrada'],
  respondida: ['cerrada'],
  cerrada: [],
}

export function assertPqrsdTransition(fromStatus: PqrsdStatus, toStatus: PqrsdStatus): void {
  if (!ALLOWED_PQRSD_TRANSITIONS[fromStatus].includes(toStatus)) {
    throw new AppError('CONFLICT', `No se puede cambiar una PQRSD de ${fromStatus} a ${toStatus}.`)
  }
}

export function transitionPatch(toStatus: PqrsdStatus, now: Date): Record<string, unknown> {
  if (toStatus === 'respondida') {
    return { status: toStatus, respondedAt: now }
  }
  if (toStatus === 'cerrada') {
    return { status: toStatus, closedAt: now }
  }
  return { status: toStatus }
}
