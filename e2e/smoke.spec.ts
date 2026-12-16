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

test('el menú de escritorio muestra las secciones principales', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')

  const nav = page.getByRole('navigation', { name: 'Menú principal' })
  await expect(nav.getByRole('button', { name: 'Planes y Proyectos' })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Atención y Servicios' })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Participa' })).toBeVisible()
  await expect(
    page.getByRole('contentinfo').getByRole('link', { name: 'Planes y Proyectos' }),
  ).toBeVisible()

  await nav.getByRole('button', { name: 'Planes y Proyectos' }).click()
  await expect(nav.getByRole('link', { name: 'Planes de Acción' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Presupuesto' })).toBeVisible()
})

test('el menú de escritorio se despliega con hover y se cierra al salir', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')

  const nav = page.getByRole('navigation', { name: 'Menú principal' })
  const trigger = nav.getByRole('button', { name: 'Planes y Proyectos' })
  const child = nav.getByRole('link', { name: 'Planes de Acción' })

  await expect(trigger).toHaveAttribute('aria-expanded', 'false')

  await trigger.hover()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect(child).toBeVisible()

  await child.hover()
  await expect(child).toBeVisible()

  await page.mouse.move(0, 0)
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(child).toBeHidden()
})

test('la barra y la franja GOV.CO no se muestran', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByText('Portal institucional')).toHaveCount(0)
  await expect(page.locator('div.bg-gov-blue')).toHaveCount(0)
  await expect(page.getByRole('contentinfo')).toBeVisible()
})

test('el menú móvil muestra las secciones y sus opciones', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Abrir menú' }).click()

  const nav = page.getByRole('navigation', { name: 'Menú principal móvil' })
  await expect(nav.getByRole('link', { name: 'Planes y Proyectos' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Atención y Servicios' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Trámites y servicios' })).toBeVisible()
})

test('una ruta inexistente responde con la página 404', async ({ page }) => {
  const response = await page.goto('/ruta-inexistente')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 2, name: 'Página no encontrada' })).toBeVisible()
})
