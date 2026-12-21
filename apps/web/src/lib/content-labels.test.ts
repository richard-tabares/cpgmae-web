import { SEARCH_CONTENT_TYPES } from '@cpgmae/contracts/search'
import { describe, expect, it } from 'vitest'
import {
  CONTRACT_STATUS_LABELS,
  CONTRACT_TYPE_LABELS,
  EVENT_STATUS_LABELS,
  NORM_TYPE_LABELS,
  NORM_VALIDITY_LABELS,
  PLAN_TYPE_LABELS,
  PROJECT_STATUS_LABELS,
  REPORT_TYPE_LABELS,
  SEARCH_SECTION_LABELS,
  SEARCH_TYPE_LABELS,
  labelFor,
  searchSectionLabel,
  searchTypeLabel,
} from './content-labels'

describe('catálogo de etiquetas', () => {
  it('define una etiqueta en español para cada tipo de búsqueda', () => {
    for (const code of SEARCH_CONTENT_TYPES) {
      expect(SEARCH_TYPE_LABELS[code]).toBeTruthy()
      expect(SEARCH_TYPE_LABELS[code]).not.toBe(code)
    }
    expect(searchTypeLabel('page')).toBe('Página')
    expect(searchTypeLabel('news')).toBe('Noticia')
    expect(searchTypeLabel('contract')).toBe('Contrato')
  })

  it('traduce los códigos de sección conocidos', () => {
    expect(searchSectionLabel('info-entidad')).toBe('Información de la entidad')
    expect(searchSectionLabel('noticias')).toBe('Noticias')
    expect(searchSectionLabel('planeacion')).toBe('Planeación, presupuesto e informes')
    expect(searchSectionLabel('atencion-y-servicios')).toBe('Atención y Servicios')
    expect(searchSectionLabel('planes-y-proyectos')).toBe('Planes y Proyectos')
    expect(SEARCH_SECTION_LABELS['grupos-interes']).toBe(
      'Información específica para grupos de interés',
    )
  })

  it('traduce tipos y estados de norma, contratación y planeación', () => {
    expect(NORM_TYPE_LABELS.ley).toBe('Ley')
    expect(NORM_VALIDITY_LABELS.derogada).toBe('Derogada')
    expect(CONTRACT_TYPE_LABELS.convenio).toBe('Convenio')
    expect(CONTRACT_STATUS_LABELS.en_ejecucion).toBe('En ejecución')
    expect(PLAN_TYPE_LABELS.plan_accion).toBe('Plan de acción')
    expect(PROJECT_STATUS_LABELS.formulacion).toBe('Formulación')
    expect(REPORT_TYPE_LABELS.informe_gestion).toBe('Informe de gestión')
    expect(EVENT_STATUS_LABELS.upcoming).toBe('Próximo')
    expect(EVENT_STATUS_LABELS.past).toBe('Finalizada')
  })

  it('conserva el valor original cuando el código es desconocido', () => {
    expect(labelFor(SEARCH_TYPE_LABELS, 'documento_futuro')).toBe('documento_futuro')
    expect(searchSectionLabel('seccion-nueva')).toBe('seccion-nueva')
  })
})
