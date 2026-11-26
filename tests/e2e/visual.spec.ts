import { test, expect } from '@playwright/test'

test('regressao visual da home', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'SEJA DONO DO FUTURO DA ARTE DIGITAL' })).toBeVisible()
  await expect(page).toHaveScreenshot('home.png', { fullPage: true, maxDiffPixelRatio: 0.02 })
})

test('regressao visual do detalhe', async ({ page }) => {
  await page.goto('/nft/nft-1')
  await expect(page.getByRole('heading', { name: /Emerald Ape/i })).toBeVisible()
  await expect(page).toHaveScreenshot('detalhe.png', { fullPage: true, maxDiffPixelRatio: 0.02 })
})
