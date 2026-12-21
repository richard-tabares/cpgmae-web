import { describe, expect, it } from 'vitest'
import {
  PAGE_SECTION_DEFINITIONS,
  PAGE_SECTION_LABELS,
  PAGE_SECTIONS,
  isKnownPublicRoute,
  isReservedPageSlug,
} from './routes.js'

describe('catálogo de secciones y rutas públicas', () => {
  it('usa los prefijos reales de las secciones del portal', () => {
    expect(PAGE_SECTIONS).toEqual([
      'institucional',
      'transparencia',
      'atencion-y-servicios',
      'participa',
      'planes-y-proyectos',
      'datos-abiertos',
      'politicas',
      'otra',
    ])
    expect(PAGE_SECTION_DEFINITIONS).toHaveLength(PAGE_SECTIONS.length)
    expect(PAGE_SECTION_LABELS['atencion-y-servicios']).toBe('Atención y Servicios')
    expect(PAGE_SECTION_LABELS['planes-y-proyectos']).toBe('Planes y Proyectos')
  })

  it('detecta slugs reservados por sección', () => {
    expect(isReservedPageSlug('institucional', 'directorio')).toBe(true)
    expect(isReservedPageSlug('transparencia', 'normatividad')).toBe(true)
    expect(isReservedPageSlug('atencion-y-servicios', 'tramites')).toBe(true)
    expect(isReservedPageSlug('planes-y-proyectos', 'planes')).toBe(true)
    expect(isReservedPageSlug('atencion-y-servicios', 'horarios-de-atencion')).toBe(false)
    expect(isReservedPageSlug('otra', 'directorio')).toBe(false)
  })

  it('reconoce rutas estáticas públicas reales y rechaza rutas obsoletas', () => {
    expect(isKnownPublicRoute('/atencion-y-servicios')).toBe(true)
    expect(isKnownPublicRoute('/planes-y-proyectos')).toBe(true)
    expect(isKnownPublicRoute('/buscar')).toBe(true)
    expect(isKnownPublicRoute('/institucional/quienes-somos')).toBe(true)
    expect(isKnownPublicRoute('/atencion')).toBe(false)
    expect(isKnownPublicRoute('/busqueda')).toBe(false)
    expect(isKnownPublicRoute('/ruta-inexistente')).toBe(false)
  })
})
