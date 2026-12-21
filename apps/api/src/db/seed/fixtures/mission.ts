import type * as schema from '../../schema/index.js'
import { fixtureIds as ids } from './ids.js'

export const NORM_FIXTURES: (typeof schema.norms.$inferInsert)[] = [
  {
    id: ids.norm,
    type: 'resolucion',
    number: '1519',
    year: 2020,
    issuingEntity: 'MinTIC',
    epigraph: 'Por la cual se definen los estándares de publicación de información pública.',
    summary: 'Estándares de accesibilidad y publicación para sedes web públicas.',
    validityStatus: 'vigente',
    publicationDate: '2020-09-11',
    officialUrl: 'https://www.mintic.gov.co/',
    mediaId: ids.media.documentV2,
    slug: 'resolucion-1519-de-2020',
  },
]

export const NORM_COMMENT_FIXTURES: (typeof schema.normComments.$inferInsert)[] = [
  {
    id: ids.normComment,
    normId: ids.norm,
    commentType: 'proyecto_normativo',
    title: 'Proyecto normativo de ejemplo',
    authorName: 'Ciudadanía',
    authorEmail: 'ciudadania@example.test',
    body: 'Comentario de prueba sobre la norma.',
    commentPeriodStart: '2026-01-01',
    commentPeriodEnd: '2026-01-31',
    mediaId: null,
  },
]

export const CONTRACT_FIXTURES: (typeof schema.contracts.$inferInsert)[] = [
  {
    id: ids.contract,
    contractType: 'contrato',
    number: 'CT-2026-001',
    object: 'Prestación de servicios de comunicaciones.',
    contractor: 'Proveedor de ejemplo S.A.S.',
    contractorDocument: '900000000-1',
    value: '15000000.00',
    modality: 'Contratación directa',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    status: 'en_ejecucion',
    secopUrl: 'https://www.colombiacompra.gov.co/',
    slug: 'contrato-ct-2026-001',
  },
]

export const CONTRACT_DOCUMENT_FIXTURES: (typeof schema.contractDocuments.$inferInsert)[] = [
  {
    id: ids.contractDocument,
    contractId: ids.contract,
    mediaId: ids.media.documentV2,
    documentType: 'contrato',
    title: 'Contrato CT-2026-001',
  },
]

export const PROJECT_FIXTURES: (typeof schema.projects.$inferInsert)[] = [
  {
    id: ids.project,
    name: 'Fortalecimiento institucional',
    slug: 'fortalecimiento-institucional',
    descriptionHtml: '<p>Proyecto de fortalecimiento de capacidades.</p>',
    descriptionText: 'Proyecto de fortalecimiento de capacidades.',
    status: 'en_ejecucion',
    year: 2026,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    budget: '50000000.00',
    mediaId: ids.media.documentV2,
  },
]

export const PLAN_FIXTURES: (typeof schema.plans.$inferInsert)[] = [
  {
    id: ids.plan,
    type: 'plan_accion',
    name: 'Plan de acción 2026',
    period: '2026',
    year: 2026,
    validityStart: '2026-01-01',
    validityEnd: '2026-12-31',
    mediaId: ids.media.documentV2,
    slug: 'plan-de-accion-2026',
  },
]

export const REPORT_FIXTURES: (typeof schema.reports.$inferInsert)[] = [
  {
    id: ids.report,
    type: 'informe_gestion',
    title: 'Informe de gestión 2026',
    period: '2026',
    year: 2026,
    publicationDate: '2026-02-20',
    mediaId: ids.media.documentV2,
    slug: 'informe-de-gestion-2026',
  },
]

export const BUDGET_FIXTURES: (typeof schema.budgets.$inferInsert)[] = [
  {
    id: ids.budget,
    year: 2026,
    approvedTotal: '120000000.00',
    executedTotal: '60000000.00',
    notes: 'Presupuesto de ejemplo.',
    mediaId: ids.media.documentV2,
  },
]

export const BUDGET_ITEM_FIXTURES: (typeof schema.budgetItems.$inferInsert)[] = [
  {
    id: ids.budgetItems[0],
    budgetId: ids.budget,
    code: '1.1',
    name: 'Funcionamiento',
    category: 'gasto',
    assignedAmount: '80000000.00',
    executedAmount: '40000000.00',
    position: 0,
  },
  {
    id: ids.budgetItems[1],
    budgetId: ids.budget,
    code: '2.1',
    name: 'Transferencias',
    category: 'ingreso',
    assignedAmount: '40000000.00',
    executedAmount: '20000000.00',
    position: 1,
  },
]

export const TRANSPARENCY_SUBSECTION_FIXTURES: {
  id: string
  sectionCode: string
  name: string
  description: string | null
  position: number
}[] = [
  {
    id: ids.transparencySubsections[0],
    sectionCode: 'info-entidad',
    name: 'Información general',
    description: 'Datos básicos de la entidad.',
    position: 0,
  },
  {
    id: ids.transparencySubsections[1],
    sectionCode: 'normatividad',
    name: 'Normas vigentes',
    description: 'Normatividad publicada por la entidad.',
    position: 0,
  },
  {
    id: ids.transparencySubsections[2],
    sectionCode: 'contratacion',
    name: 'Contratos y convenios',
    description: 'Procesos contractuales publicados.',
    position: 0,
  },
]

export const TRANSPARENCY_ITEM_FIXTURES: {
  id: string
  subsectionId: string
  contentType: string
  contentId: string | null
  linkTitle?: string | null
  linkUrl?: string | null
  linkSummary?: string | null
  position: number
}[] = [
  {
    id: ids.transparencyItems[0],
    subsectionId: ids.transparencySubsections[0],
    contentType: 'page',
    contentId: ids.pageAbout,
    position: 0,
  },
  {
    id: ids.transparencyItems[1],
    subsectionId: ids.transparencySubsections[1],
    contentType: 'norm',
    contentId: ids.norm,
    position: 0,
  },
  {
    id: ids.transparencyItems[2],
    subsectionId: ids.transparencySubsections[2],
    contentType: 'contract',
    contentId: ids.contract,
    position: 0,
  },
]

export const DATASET_FIXTURES: (typeof schema.datasets.$inferInsert)[] = [
  {
    id: ids.dataset,
    name: 'Presupuesto 2026',
    slug: 'presupuesto-2026',
    description: 'Datos de presupuesto y ejecución.',
    formats: ['CSV', 'JSON'],
    license: 'CC-BY-4.0',
    datosGovUrl: 'https://www.datos.gov.co/',
    publicationDate: '2026-01-31',
  },
]

export const DATASET_RESOURCE_FIXTURES: (typeof schema.datasetResources.$inferInsert)[] = [
  {
    id: ids.datasetResources[0],
    datasetId: ids.dataset,
    name: 'Presupuesto 2026 en CSV',
    format: 'CSV',
    mediaId: null,
    url: 'https://www.datos.gov.co/resource/presupuesto-2026.csv',
  },
  {
    id: ids.datasetResources[1],
    datasetId: ids.dataset,
    name: 'Presupuesto 2026 en PDF',
    format: 'PDF',
    mediaId: ids.media.documentV2,
    url: null,
  },
]
