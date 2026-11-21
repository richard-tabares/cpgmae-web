import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const routes = [
  {
    name: 'portada',
    path: '/',
    heading: 'Información pública al alcance de la ciudadanía',
    level: 1 as const,
  },
  {
    name: 'transparencia',
    path: '/transparencia',
    heading: 'Transparencia y acceso a la información pública',
    level: 1 as const,
  },
  { name: 'noticias', path: '/noticias', heading: 'Noticias', level: 1 as const },
  { name: 'búsqueda', path: '/buscar', heading: 'Buscar en el portal', level: 1 as const },
  { name: 'pqrsd', path: '/pqrsd', heading: 'Radicar PQRSD', level: 1 as const },
  { name: 'mapa del sitio', path: '/mapa-del-sitio', heading: 'Mapa del sitio', level: 1 as const },
  {
    name: 'catálogo',
    path: '/diseno',
    heading: 'Catálogo de componentes accesibles',
    level: 1 as const,
  },
]

for (const route of routes) {
  test(`@a11y ${route.name} no presenta violaciones`, async ({ page }) => {
    await page.goto(route.path)
    await expect(
      page.getByRole('heading', { level: route.level, name: route.heading }),
    ).toBeVisible()
    await page.evaluate(async () => {
      await document.fonts.ready
    })

    const results = await new AxeBuilder({ page }).withTags(tags).analyze()
    const violations = results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      targets: violation.nodes.map((node) => node.target.join(' ')),
    }))

    expect(violations).toEqual([])
  })
}
