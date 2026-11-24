import { expect, test } from '@playwright/test'

const adminEmail = process.env.E2E_ADMIN_EMAIL
const adminPassword = process.env.E2E_ADMIN_PASSWORD

test.describe('mutaciones del panel administrativo', () => {
  if (adminEmail === undefined || adminPassword === undefined) return

  const email = adminEmail
  const password = adminPassword

  test('crea, edita y retira una página desde el navegador', async ({ context, page }) => {
    const signIn = await context.request.post('/api/auth/sign-in/email', {
      data: { email, password },
    })
    expect(signIn.ok()).toBeTruthy()

    const body = (await signIn.json().catch(() => ({}))) as { twoFactorRedirect?: unknown }
    expect(
      body.twoFactorRedirect ?? false,
      'La cuenta E2E no debe requerir segundo factor.',
    ).toBe(false)

    const suffix = Date.now()
    const title = `E2E Página ${suffix}`
    const editedTitle = `${title} editada`
    const slug = `e2e-pagina-${suffix}`

    await page.goto('/gestion/contenido/paginas/nueva')
    await page.getByLabel('Título', { exact: true }).fill(title)
    await page.getByLabel('Slug', { exact: true }).fill(slug)
    await page.getByLabel('Cuerpo', { exact: true }).fill('<p>Contenido de prueba E2E.</p>')
    await page.getByRole('button', { name: 'Crear página' }).click()

    await expect(page.getByText('Página creada')).toBeVisible()
    await expect(page).toHaveURL(/\/gestion\/contenido\/paginas$/)
    await expect(page.getByText(title)).toBeVisible()

    const createdRow = page.getByRole('row', { name: new RegExp(title) })
    await createdRow.getByRole('link', { name: 'Editar' }).click()
    await page.getByLabel('Título', { exact: true }).fill(editedTitle)
    await page.getByRole('button', { name: 'Guardar cambios' }).click()

    await expect(page.getByText('Cambios guardados')).toBeVisible()

    await page.goto('/gestion/contenido/paginas')
    const editedRow = page.getByRole('row', { name: new RegExp(editedTitle) })
    await expect(editedRow).toBeVisible()
    await editedRow.getByRole('button', { name: 'Retirar' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Retirar' }).click()

    await expect(page.getByText('Página retirada')).toBeVisible()
    await expect(page.getByText(editedTitle)).toHaveCount(0)
  })
})
