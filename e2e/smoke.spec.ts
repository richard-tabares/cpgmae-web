import { expect, test } from '@playwright/test'

test('la página de humo responde', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1, name: 'CPGMAE' })).toBeVisible()
})
