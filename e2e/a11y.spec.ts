import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const routes = [
  { name: 'portada', path: '/', heading: 'CPGMAE' },
  { name: 'catálogo', path: '/diseno', heading: 'Catálogo de componentes accesibles' },
]

for (const route of routes) {
  test(`@a11y ${route.name} no presenta violaciones`, async ({ page }) => {
    await page.goto(route.path)
    await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible()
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
