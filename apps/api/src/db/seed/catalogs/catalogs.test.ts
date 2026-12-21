import { isKnownPublicRoute } from '@cpgmae/contracts/content'
import { describe, expect, it } from 'vitest'
import { INITIAL_SETTINGS, NAVIGATION_MENUS, TRANSPARENCY_SECTIONS } from './index.js'
import { navigationItemsFor } from './navigation.js'

describe('catálogos de fase 2', () => {
  it('define exactamente las diez secciones de Transparencia', () => {
    expect(TRANSPARENCY_SECTIONS).toHaveLength(10)
    expect(new Set(TRANSPARENCY_SECTIONS.map((section) => section.code)).size).toBe(10)
    expect(new Set(TRANSPARENCY_SECTIONS.map((section) => section.position)).size).toBe(10)
  })

  it('marca la sección tributaria como no aplicable con justificación', () => {
    const section = TRANSPARENCY_SECTIONS.find((item) => item.code === 'tributaria')

    expect(section?.notApplicable).toBe(true)
    expect(section?.justification?.length).toBeGreaterThan(0)
  })

  it('define claves de configuración únicas', () => {
    expect(new Set(INITIAL_SETTINGS.map((setting) => setting.key)).size).toBe(
      INITIAL_SETTINGS.length,
    )
  })

  it('define la navegación completa de cabecera y pie', () => {
    const header = NAVIGATION_MENUS.find((menu) => menu.location === 'header')
    const footer = NAVIGATION_MENUS.find((menu) => menu.location === 'footer')

    expect(
      header?.items.filter((item) => item.parentKey === null).map((item) => item.label),
    ).toEqual([
      'Inicio',
      'Institucional',
      'Planes y Proyectos',
      'Transparencia',
      'Atención y Servicios',
      'Participa',
      'Noticias',
    ])
    expect(header?.items.some((item) => item.label === 'Trámites y servicios')).toBe(true)
    expect(header?.items.some((item) => item.label === 'Información tributaria')).toBe(true)
    const directory = header?.items.find((item) => item.key === 'institucional-directorio')
    expect(directory).toMatchObject({
      parentKey: 'institucional',
      label: 'Directorio institucional',
      url: '/institucional/directorio',
      position: 6,
    })
    expect(footer?.items.length).toBeGreaterThanOrEqual(8)

    const ids = NAVIGATION_MENUS.flatMap((menu) => [menu.id, ...menu.items.map((item) => item.id)])
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('valida padres y rutas internas de la navegación', () => {
    for (const menu of NAVIGATION_MENUS) {
      const keys = new Set(menu.items.map((item) => item.key))
      for (const item of menu.items) {
        expect(item.url.startsWith('/')).toBe(true)
        expect(isKnownPublicRoute(item.url)).toBe(true)
        if (item.parentKey !== null) {
          expect(keys.has(item.parentKey)).toBe(true)
        }
      }
      const rows = navigationItemsFor(menu)
      for (const row of rows) {
        if (row.parentId !== null) {
          expect(rows.some((parent) => parent.id === row.parentId)).toBe(true)
        }
      }
    }
  })
})
