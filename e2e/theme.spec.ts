import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

test('el portal público inicia en claro y alterna a oscuro de forma persistente', async ({
  page,
  context,
}) => {
  await page.goto('/')

  const wrapper = page.locator('[data-theme]').first()
  const toggle = page.getByRole('button', { name: /Cambiar a tema/ })

  await expect(wrapper).toHaveAttribute('data-theme', 'light')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')

  await toggle.click()

  await expect(wrapper).toHaveAttribute('data-theme', 'dark')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')

  const cookies = await context.cookies()
  expect(cookies.find((cookie) => cookie.name === 'cpgmae.theme.public')?.value).toBe('dark')
  expect(cookies.find((cookie) => cookie.name === 'cpgmae.theme.admin')).toBeUndefined()

  await page.reload()
  await expect(page.locator('[data-theme]').first()).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('button', { name: /Cambiar a tema/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await page.goto('/noticias')
  await expect(page.locator('[data-theme]').first()).toHaveAttribute('data-theme', 'dark')
})

test('las preferencias del portal público y del panel administrativo son independientes', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Cambiar a tema/ }).click()
  await expect(page.locator('[data-theme]').first()).toHaveAttribute('data-theme', 'dark')

  await page.goto('/restablecer-contrasena')
  const adminWrapper = page.locator('[data-theme]').first()
  await expect(adminWrapper).toHaveAttribute('data-theme', 'light')

  await page.getByRole('button', { name: /Cambiar a tema/ }).click()
  await expect(adminWrapper).toHaveAttribute('data-theme', 'dark')

  const cookies = await context.cookies()
  expect(cookies.find((cookie) => cookie.name === 'cpgmae.theme.public')?.value).toBe('dark')
  expect(cookies.find((cookie) => cookie.name === 'cpgmae.theme.admin')?.value).toBe('dark')
})

test('el servidor aplica el tema guardado antes de la primera pintura', async ({ request }) => {
  const response = await request.get('/', {
    headers: { cookie: 'cpgmae.theme.public=dark' },
  })

  expect(response.ok()).toBeTruthy()
  expect(await response.text()).toContain('data-theme="dark"')
})

test('la impresión usa tema claro aunque el tema oscuro esté activo', async ({ page, context }) => {
  await context.addCookies([
    { name: 'cpgmae.theme.public', value: 'dark', url: 'http://localhost:3000' },
  ])
  await page.goto('/')

  const wrapper = page.locator('[data-theme]').first()
  await expect(wrapper).toHaveAttribute('data-theme', 'dark')

  const screenBackground = await wrapper.evaluate((element) => {
    return getComputedStyle(element).backgroundColor
  })
  expect(screenBackground).toBe('rgb(17, 23, 20)')

  await page.emulateMedia({ media: 'print' })

  const printBackground = await wrapper.evaluate((element) => {
    return getComputedStyle(element).backgroundColor
  })
  expect(printBackground).toBe('rgb(255, 255, 255)')
})

test('@a11y la portada y el catálogo no presentan violaciones en tema oscuro', async ({
  page,
  context,
}) => {
  await context.addCookies([
    { name: 'cpgmae.theme.public', value: 'dark', url: 'http://localhost:3000' },
  ])

  for (const path of ['/', '/diseno']) {
    await page.goto(path)
    await page.evaluate(async () => {
      await document.fonts.ready
    })

    const results = await new AxeBuilder({ page }).withTags(tags).analyze()
    const violations = results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      targets: violation.nodes.map((node) => node.target.join(' ')),
    }))

    expect(violations, `Ruta ${path} en tema oscuro`).toEqual([])
  }
})
