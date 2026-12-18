import { expect, test } from '@playwright/test'

test('la búsqueda institucional devuelve resultados con filtros', async ({ page }) => {
  await page.goto('/buscar?q=informe')
  await expect(page.getByRole('heading', { level: 1, name: 'Buscar en el portal' })).toBeVisible()
  await expect(page.getByText(/resultados encontrados/i)).toBeVisible()
})

test('la búsqueda encuentra coincidencias parciales y las resalta', async ({ page }) => {
  await page.goto('/buscar?q=inform')
  await expect(page.getByRole('heading', { level: 1, name: 'Buscar en el portal' })).toBeVisible()
  await expect(page.getByText(/resultados encontrados/i)).toBeVisible()
  await expect(page.locator('mark').first()).toBeVisible()
})

test('la agenda de actividades está disponible', async ({ page }) => {
  await page.goto('/eventos')
  await expect(page.getByRole('heading', { level: 1, name: 'Agenda de actividades' })).toBeVisible()
})

test('el sitemap y robots están disponibles', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.ok()).toBeTruthy()
  expect(await sitemap.text()).toContain('<urlset')

  const robots = await request.get('/robots.txt')
  expect(robots.ok()).toBeTruthy()
  expect(await robots.text()).toContain('Sitemap:')
})

test('la transparencia pública funciona como acordeón exclusivo', async ({ page }) => {
  await page.goto('/transparencia')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Transparencia y acceso a la información pública' }),
  ).toBeVisible()

  const triggers = page.locator('main button[aria-controls]')
  const first = triggers.nth(0)
  const second = triggers.nth(1)

  await expect(first).toHaveAttribute('aria-expanded', 'false')
  await expect(second).toHaveAttribute('aria-expanded', 'false')

  await first.click()
  await expect(first).toHaveAttribute('aria-expanded', 'true')
  await expect(second).toHaveAttribute('aria-expanded', 'false')

  await second.click()
  await expect(first).toHaveAttribute('aria-expanded', 'false')
  await expect(second).toHaveAttribute('aria-expanded', 'true')

  await second.click()
  await expect(second).toHaveAttribute('aria-expanded', 'false')
})

test('el formulario PQRSD expone los campos mínimos', async ({ page }) => {
  await page.goto('/pqrsd')
  await expect(page.getByLabel('Tipo de PQRSD')).toBeVisible()
  await expect(page.getByLabel('Asunto')).toBeVisible()
  await expect(page.getByLabel('Descripción de la solicitud')).toBeVisible()
  await expect(page.getByLabel('Acepto el tratamiento de mis datos personales')).toBeVisible()
})
