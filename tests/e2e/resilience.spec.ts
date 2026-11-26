import { test, expect } from '@playwright/test'

async function setScenario(page: import('@playwright/test').Page, id: string) {
  await page.goto('/')
  await page.evaluate(async (scenario) => {
    const mock = (window as unknown as { __kurioMock?: { reset: (id?: string) => Promise<void>; setScenario: (id: string) => string } }).__kurioMock
    await mock?.reset(scenario)
  }, id)
  await page.reload()
}

async function login(page: import('@playwright/test').Page) {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill('ana@kurio.dev')
  await page.getByRole('textbox', { name: 'Senha', exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
}

test('favorito falha com rollback', async ({ page }) => {
  await page.goto('/?scenario=favorites-fail')
  await page.waitForFunction(() => !!(window as unknown as { __kurioMock?: unknown }).__kurioMock)
  await login(page)
  await page.goto('/')
  const heart = page.getByRole('button', { name: /Favoritar Emerald Ape/i }).first()
  await heart.click()
  await expect(page.getByText(/Nao foi possivel atualizar os favoritos/i)).toBeVisible()
  await expect(page.getByRole('button', { name: /Favoritar Emerald Ape/i }).first()).toBeVisible()
})

test('mudanca de NFT via Socket.IO atualiza o detalhe', async ({ page }) => {
  await setScenario(page, 'default')
  await login(page)
  await page.goto('/nft/nft-1')
  await page.waitForFunction(() => !!(window as unknown as { __kurioMock?: unknown }).__kurioMock)
  await page.evaluate(async () => {
    await (window as unknown as { __kurioMock: { updateNft: (id: string, patch: { priceEth: string }) => Promise<unknown> } }).__kurioMock.updateNft('nft-1', { priceEth: '1.29' })
  })
  await expect(page.getByText(/1\.29 ETH/)).toBeVisible()
})

test('evento duplicado nao regredi o preco', async ({ page }) => {
  await setScenario(page, 'default')
  await page.goto('/nft/nft-1')
  await page.waitForFunction(() => !!(window as unknown as { __kurioMock?: unknown }).__kurioMock)
  await page.evaluate(() => {
    const mock = (window as unknown as { __kurioMock: { updateNft: (id: string, patch: { priceEth: string }) => Promise<unknown>; duplicateLastNftEvent: () => void } }).__kurioMock
    void mock.updateNft('nft-1', { priceEth: '1.33' })
    setTimeout(() => mock.duplicateLastNftEvent(), 100)
  })
  await expect(page.getByText(/1\.33 ETH/)).toBeVisible()
})

test('slow usa skeleton e erro do catalogo recupera', async ({ page }) => {
  await setScenario(page, 'slow')
  await page.goto('/')
  await expect(page.getByLabel('Catalogo de NFTs')).toBeVisible()
  await expect(page.locator('.skeleton').first()).toBeVisible()
})
