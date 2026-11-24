import type { TransparencyContentType } from '@cpgmae/contracts/mission'

export const TRANSPARENCY_CONTENT_LABELS: Record<TransparencyContentType, string> = {
  page: 'Página',
  document: 'Documento',
  norm: 'Norma',
  contract: 'Contrato',
  plan: 'Plan',
  report: 'Informe',
  project: 'Proyecto',
  dataset: 'Dataset',
}

export const TRANSPARENCY_CONTENT_TYPES: TransparencyContentType[] = [
  'page',
  'document',
  'norm',
  'contract',
  'plan',
  'report',
  'project',
  'dataset',
]
