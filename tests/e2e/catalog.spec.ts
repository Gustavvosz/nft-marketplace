import { test, expect } from '@playwright/test'

async function resetMocks(page: import('@playwright/test').Page) {
  await page.goto('/')
  await page.evaluate(async () => {
    const mock = (window as unknown as { __kurioMock?: { reset: (id?: string) => Promise<void> } }).__kurioMock
    await mock?.reset('default')
    localStorage.clear()
  })
  await page.reload()
}

test('exibe o catalogo e filtra por busca', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'SEJA DONO DO FUTURO DA ARTE DIGITAL' })).toBeVisible()
  await expect(page.getByText('NFTs', { exact: false }).first()).toBeVisible()

  const search = page.getByRole('searchbox', { name: 'Buscar NFTs' })
  await search.fill('Emerald')
  await expect(page).toHaveURL(/q=Emerald/)
  await expect(page.getByText(/Emerald Ape/i).first()).toBeVisible()
})

test('login demonstra sessao autenticada', async ({ page }) => {
  await page.goto('/login')

  await page.getByLabel('E-mail').fill('ana@kurio.dev')
  await page.getByRole('textbox', { name: 'Senha', exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()

  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByText('Ana Souza')).toBeVisible()
})

test('abre pagina de detalhe de um NFT', async ({ page }) => {
  await page.goto('/nft/nft-1')

  await expect(page.getByRole('heading', { name: /Emerald Ape/i })).toBeVisible()
  await expect(page.getByRole('radio', { name: /1\/50/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Adicionar ao carrinho' })).toBeEnabled()
})

test('combina filtros, ordenacao, paginacao e restaura URL', async ({ page }) => {
  await resetMocks(page)
  await page.goto('/')
  await page.getByRole('checkbox', { name: /Arte digital/ }).check()
  await page.getByRole('checkbox', { name: /Ethereum/ }).check()
  await page.getByLabel('Preco minimo').fill('0.5')
  await page.getByLabel('Preco maximo').fill('5')
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await page.getByLabel('Ordenar por:').selectOption('price-asc')

  await expect(page).toHaveURL(/category=arte-digital/)
  await expect(page).toHaveURL(/network=ethereum/)
  await expect(page).toHaveURL(/sort=price-asc/)
  await page.reload()
  await expect(page).toHaveURL(/category=arte-digital/)
  await expect(page.getByRole('checkbox', { name: /Arte digital/ })).toBeChecked()
})

test('acesso direto inexistente mostra estado not found', async ({ page }) => {
  await page.goto('/nft/nft-nao-existe')
  await expect(page.getByRole('heading', { name: 'NFT nao encontrado' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Voltar ao catalogo' })).toBeVisible()
})
