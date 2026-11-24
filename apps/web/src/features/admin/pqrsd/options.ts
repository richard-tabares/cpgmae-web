import type { PqrsdStatus, PqrsdType } from '@cpgmae/contracts/pqrsd'
import type { BadgeVariant } from '@/components/ui'

export const PQRSD_TYPE_LABELS: Record<PqrsdType, string> = {
  peticion: 'Petición',
  queja: 'Queja',
  reclamo: 'Reclamo',
  solicitud_informacion: 'Solicitud de información',
  denuncia: 'Denuncia',
  sugerencia: 'Sugerencia',
}

export const PQRSD_STATUS_LABELS: Record<PqrsdStatus, string> = {
  radicada: 'Radicada',
  asignada: 'Asignada',
  en_tramite: 'En trámite',
  respondida: 'Respondida',
  cerrada: 'Cerrada',
  vencida: 'Vencida',
}

export const PQRSD_STATUS_BADGE: Record<PqrsdStatus, BadgeVariant> = {
  radicada: 'info',
  asignada: 'warning',
  en_tramite: 'warning',
  respondida: 'success',
  cerrada: 'neutral',
  vencida: 'error',
}

export const PQRSD_ALLOWED_TRANSITIONS: Record<PqrsdStatus, readonly PqrsdStatus[]> = {
  radicada: ['asignada', 'en_tramite'],
  asignada: ['en_tramite', 'respondida'],
  en_tramite: ['respondida'],
  vencida: ['respondida', 'cerrada'],
  respondida: ['cerrada'],
  cerrada: [],
}

export const PQRSD_EXTENSION_MAX_DAYS: Record<PqrsdType, number> = {
  peticion: 8,
  queja: 8,
  reclamo: 8,
  solicitud_informacion: 5,
  denuncia: 8,
  sugerencia: 8,
}

export function isPqrsdOverdue(dueAt: string, status: PqrsdStatus): boolean {
  if (status === 'respondida' || status === 'cerrada' || status === 'vencida') {
    return status === 'vencida'
  }
  return new Date(dueAt).getTime() < Date.now()
}
