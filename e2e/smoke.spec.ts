import { expect, test } from '@playwright/test'

test('la portada responde y muestra la navegación principal', async ({ page }) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Información pública al alcance de la ciudadanía',
    }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Transparencia' }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Radicar PQRSD' }).first()).toBeVisible()
})

test('una ruta inexistente responde con la página 404', async ({ page }) => {
  const response = await page.goto('/ruta-inexistente')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 2, name: 'Página no encontrada' })).toBeVisible()
})
