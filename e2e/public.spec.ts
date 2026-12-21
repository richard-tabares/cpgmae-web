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

test('el buscador del header muestra resultados en un modal sin cambiar la URL', async ({
  page,
}) => {
  await page.goto('/')
  const urlBefore = page.url()
  const trigger = page.getByRole('button', { name: /Buscar en el portal/ })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Buscar en el portal' })
  await expect(dialog).toBeVisible()
  await expect(page).toHaveURL(urlBefore)
  await expect(dialog.getByLabel('Texto')).toBeFocused()

  await dialog.getByRole('button', { name: 'Buscar' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Ingresa al menos dos caracteres')
  await expect(page).toHaveURL(urlBefore)

  await dialog.getByLabel('Texto').fill('informe')
  await dialog.getByRole('button', { name: 'Buscar' }).click()
  await expect(dialog.getByText(/resultados encontrados/i)).toBeVisible()
  await expect(dialog.locator('mark').first()).toBeVisible()
  await expect(page).toHaveURL(urlBefore)

  await dialog.getByRole('button', { name: 'Cerrar' }).click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()

  await trigger.click()
  const reopened = page.getByRole('dialog', { name: 'Buscar en el portal' })
  await expect(reopened.getByText(/resultados encontrados/i)).toBeVisible()
  await expect(page).toHaveURL(urlBefore)

  await reopened.locator('h3 a').first().click()
  await expect(page).not.toHaveURL(urlBefore)
  await expect(page.getByRole('dialog', { name: 'Buscar en el portal' })).toBeHidden()
})

test('el buscador del header prellena filtros desde la URL de búsqueda', async ({ page }) => {
  await page.goto('/buscar?q=informe&type=news')
  const trigger = page.getByRole('button', { name: /Buscar en el portal: informe/ })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Buscar en el portal' })
  await expect(dialog.getByLabel('Texto')).toHaveValue('informe')
  await expect(dialog.getByLabel('Tipo')).toHaveValue('news')
  await expect(dialog.getByLabel('Sección')).toHaveValue('')
  await expect(page).toHaveURL(/\/buscar\?q=informe&type=news/)
})

test('la portada usa enlaces descriptivos en sus secciones', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Ver todas las noticias' })).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Ver todos los proyectos y convenios' }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver todos los datos abiertos' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver todas las actividades' })).toBeVisible()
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

for (const path of ['/transparencia', '/transparencia/info-entidad']) {
  test(`la búsqueda general está disponible desde ${path}`, async ({ page }) => {
    await page.goto(path)
    const urlBefore = page.url()
    const trigger = page.locator('main').getByRole('button', { name: 'Buscar en el portal' })
    await trigger.click()

    const dialog = page.getByRole('dialog', { name: 'Buscar en el portal' })
    await expect(dialog).toBeVisible()
    await expect(page).toHaveURL(urlBefore)
    await expect(dialog.getByLabel('Texto')).toHaveValue('')
    await expect(dialog.getByLabel('Sección')).toHaveValue('')

    await dialog.getByLabel('Texto').fill('informe')
    await dialog.getByRole('button', { name: 'Buscar' }).click()
    await expect(dialog.getByText(/resultados encontrados/i)).toBeVisible()
    await expect(page).toHaveURL(urlBefore)

    await dialog.getByRole('button', { name: 'Cerrar' }).click()
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })
}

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

test('el formulario PQRSD expone los campos mínimos y la ayuda al pasar el mouse', async ({
  page,
}) => {
  await page.goto('/pqrsd')
  await expect(page.getByRole('combobox', { name: /Tipo de PQRSD/ })).toBeVisible()
  await expect(page.getByLabel('Asunto')).toBeVisible()
  await expect(page.getByLabel('Descripción de la solicitud')).toBeVisible()
  await expect(page.getByLabel('Acepto el tratamiento de mis datos personales')).toBeVisible()

  const helpTrigger = page.getByRole('button', { name: 'Ayuda para elegir el tipo de PQRSD' })
  const helpHeading = page.getByRole('heading', {
    level: 2,
    name: 'Ayuda para elegir el tipo de PQRSD',
  })
  await expect(helpTrigger).toHaveAttribute('aria-expanded', 'false')
  await expect(helpHeading).toHaveCount(0)

  await helpTrigger.hover()
  await expect(helpTrigger).toHaveAttribute('aria-expanded', 'true')
  await expect(helpHeading).toBeVisible()
  await expect(
    page.getByText(
      'Solicito conocer el presupuesto ejecutado, los contratos o la información pública de la entidad.',
    ),
  ).toBeVisible()

  await page.getByRole('heading', { level: 1 }).hover()
  await expect(helpHeading).toHaveCount(0)
})
