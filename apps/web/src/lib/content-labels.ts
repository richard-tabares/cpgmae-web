import type { EventStatus } from '@cpgmae/contracts/content'
import type {
  ContractStatus,
  ContractType,
  NormType,
  NormValidityStatus,
  PlanType,
  ProjectStatus,
  ReportType,
} from '@cpgmae/contracts/mission'
import { SEARCH_SECTION_NAMES, type SearchContentType } from '@cpgmae/contracts/search'

export const SEARCH_TYPE_LABELS: Record<SearchContentType, string> = {
  page: 'Página',
  news: 'Noticia',
  event: 'Evento',
  norm: 'Norma',
  norm_comment: 'Comentario de norma',
  contract: 'Contrato',
  project: 'Proyecto',
  plan: 'Plan',
  report: 'Informe',
  dataset: 'Conjunto de datos',
  faq: 'Pregunta frecuente',
  gallery: 'Galería',
  budget: 'Presupuesto',
}

export const SEARCH_SECTION_LABELS: Record<string, string> = {
  ...SEARCH_SECTION_NAMES,
  'info-entidad': 'Información de la entidad',
  tramites: 'Trámites',
  'grupos-interes': 'Información específica para grupos de interés',
  'obligacion-reporte': 'Obligación de reporte de información específica por parte de la entidad',
  tributaria: 'Información tributaria en entidades territoriales locales',
}

export const NORM_TYPE_LABELS: Record<NormType, string> = {
  ley: 'Ley',
  decreto: 'Decreto',
  resolucion: 'Resolución',
  acuerdo: 'Acuerdo',
  circular: 'Circular',
  ordenanza: 'Ordenanza',
  otro: 'Otro',
}

export const NORM_VALIDITY_LABELS: Record<NormValidityStatus, string> = {
  vigente: 'Vigente',
  derogada: 'Derogada',
  modificada: 'Modificada',
  compilada: 'Compilada',
}

export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
  contrato: 'Contrato',
  convenio: 'Convenio',
}

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  celebrado: 'Celebrado',
  en_ejecucion: 'En ejecución',
  terminado: 'Terminado',
  liquidado: 'Liquidado',
  otro: 'Otro',
}

export const PLAN_TYPE_LABELS: Record<PlanType, string> = {
  plan_accion: 'Plan de acción',
  plan_desarrollo: 'Plan de desarrollo',
  plan_anticorrupcion: 'Plan anticorrupción',
  otro: 'Otro',
}

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  formulacion: 'Formulación',
  en_ejecucion: 'En ejecución',
  terminado: 'Terminado',
  suspendido: 'Suspendido',
  otro: 'Otro',
}

export const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  informe_gestion: 'Informe de gestión',
  rendicion_cuentas: 'Rendición de cuentas',
  informe_anual: 'Informe anual',
  otro: 'Otro',
}

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  upcoming: 'Próximo',
  ongoing: 'En curso',
  past: 'Finalizada',
}

export function labelFor(labels: Record<string, string>, value: string): string {
  return labels[value] ?? value
}

export function searchTypeLabel(value: string): string {
  return labelFor(SEARCH_TYPE_LABELS, value)
}

export function searchSectionLabel(code: string): string {
  return labelFor(SEARCH_SECTION_LABELS, code)
}
