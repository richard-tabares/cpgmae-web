import { describe, expect, it } from 'vitest'
import { isCatalogEnabled } from './catalog-access'

describe('isCatalogEnabled', () => {
  it('habilita el catálogo fuera de producción', () => {
    expect(isCatalogEnabled({ NODE_ENV: 'development' })).toBe(true)
    expect(isCatalogEnabled({ NODE_ENV: 'test' })).toBe(true)
  })

  it('lo deshabilita en producción por defecto', () => {
    expect(isCatalogEnabled({ NODE_ENV: 'production' })).toBe(false)
    expect(isCatalogEnabled({ NODE_ENV: 'production', DESIGN_SYSTEM_CATALOG: 'false' })).toBe(false)
  })

  it('lo habilita en producción solo con la variable en enabled', () => {
    expect(isCatalogEnabled({ NODE_ENV: 'production', DESIGN_SYSTEM_CATALOG: 'enabled' })).toBe(
      true,
    )
  })
})
