import type { TransparencyContentType } from '@cpgmae/contracts/mission'

export const TRANSPARENCY_CONTENT_LABELS: Record<TransparencyContentType, string> = {
  page: 'Página',
  media: 'Medio',
  norm: 'Norma',
  contract: 'Contrato',
  plan: 'Plan',
  report: 'Informe',
  project: 'Proyecto',
  dataset: 'Dataset',
  link: 'Enlace (URL)',
}

export const TRANSPARENCY_CONTENT_TYPES: TransparencyContentType[] = [
  'media',
  'link',
  'page',
  'norm',
  'contract',
  'plan',
  'report',
  'project',
  'dataset',
]
