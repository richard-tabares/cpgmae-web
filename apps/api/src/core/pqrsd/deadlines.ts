import type { PqrsdStatus, PqrsdType } from '@cpgmae/contracts/pqrsd'
import { addBusinessDays } from './business-days.js'

export const PQRSD_DEADLINE_BUSINESS_DAYS: Record<PqrsdType, number> = {
  peticion: 15,
  queja: 15,
  reclamo: 15,
  solicitud_informacion: 10,
  denuncia: 15,
  sugerencia: 15,
}

export function calculateDueAt(type: PqrsdType, receivedAt: Date): Date {
  return addBusinessDays(receivedAt, PQRSD_DEADLINE_BUSINESS_DAYS[type])
}

export function effectivePqrsdStatus(
  status: PqrsdStatus,
  dueAt: Date,
  now = new Date(),
): PqrsdStatus {
  const stillOpen = status !== 'respondida' && status !== 'cerrada' && status !== 'vencida'
  return stillOpen && dueAt.getTime() < now.getTime() ? 'vencida' : status
}

export function effectiveDueAt(row: { dueAt: Date; extendedDueAt: Date | null }): Date {
  return row.extendedDueAt ?? row.dueAt
}

export function maxExtensionBusinessDays(type: PqrsdType): number {
  return Math.min(15, Math.ceil(PQRSD_DEADLINE_BUSINESS_DAYS[type] / 2))
}
