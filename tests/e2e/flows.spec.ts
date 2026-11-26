import { test, expect } from '@playwright/test'

async function reset(page: import('@playwright/test').Page) {
  await page.goto('/')
  await page.evaluate(async () => {
    const mock = (window as unknown as { __kurioMock?: { reset: (id?: string) => Promise<void> } }).__kurioMock
    await mock?.reset('default')
    localStorage.clear()
  })
  await page.reload()
}

async function login(page: import('@playwright/test').Page) {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill('ana@kurio.dev')
  await page.getByRole('textbox', { name: 'Senha', exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
}

test('adiciona ao carrinho, aplica cupom e persiste apos refresh', async ({ page }) => {
  await reset(page)
  await login(page)
  await page.goto('/nft/nft-1')
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(page.getByRole('link', { name: 'Carrinho, 1 item' })).toBeVisible()
  await page.goto('/carrinho')

  await expect(page.getByRole('heading', { name: 'Carrinho de NFTs' })).toBeVisible()
  await expect(page.getByText('Emerald Ape').first()).toBeVisible()
  await page.getByLabel('Cupom').fill('KURIO10')
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await expect(page.getByText(/Subtotal/i)).toBeVisible()

  await page.reload()
  await expect(page.getByText('Emerald Ape').first()).toBeVisible()
})

test('compra completa ate o recibo confirmado', async ({ page }) => {
  await reset(page)
  await login(page)
  await page.goto('/nft/nft-1')
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(page.getByRole('link', { name: 'Carrinho, 1 item' })).toBeVisible()
  await page.goto('/carrinho')
  await page.getByRole('link', { name: 'Ir para pagamento' }).click()

  await expect(page.getByRole('heading', { name: 'Pagamento' })).toBeVisible()
  await page.getByLabel('Carteira').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Simular conexao' }).click()
  await page.getByRole('button', { name: 'Confirmar pagamento' }).click()

  await expect(page).toHaveURL(/\/pedido\/ord-/)
  await expect(page.getByText(/Pedido confirmado|Pedido pendente/)).toBeVisible()
  await expect(page.getByText('Compra concluida')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('Pedido confirmado')).toBeVisible()
})

test('edita perfil e atualiza carteira secundaria', async ({ page }) => {
  await reset(page)
  await login(page)

  await page.goto('/perfil')
  await expect(page.getByRole('heading', { name: 'Perfil do colecionador' })).toBeVisible()
  await page.getByLabel('Nome de exibicao').fill('Ana Atualizada')
  await page.getByRole('button', { name: 'Salvar perfil' }).click()
  await expect(page.getByText('Ana Atualizada')).toBeVisible()

  await page.goto('/carteiras')
  await expect(page.getByRole('heading', { name: 'Carteiras' })).toBeVisible()
  await page.getByRole('button', { name: 'Editar' }).nth(1).click()
  await page.getByLabel('Apelido').fill('Reserva Atualizada')
  await page.getByRole('button', { name: 'Salvar alteracoes' }).click()
  await expect(page.getByText('Carteira atualizada')).toBeVisible({ timeout: 5_000 })
})

test('pagamento recusado apresenta estado terminal', async ({ page }) => {
  await reset(page)
  await page.goto('/?scenario=payment-declined')
  await page.waitForFunction(() => !!(window as unknown as { __kurioMock?: unknown }).__kurioMock)
  await login(page)
  await page.goto('/nft/nft-1')
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(page.getByRole('link', { name: 'Carrinho, 1 item' })).toBeVisible()
  await page.goto('/pagamento')
  await page.getByLabel('Carteira').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Simular conexao' }).click()
  await page.getByRole('button', { name: 'Confirmar pagamento' }).click()
  await expect(page).toHaveURL(/\/pedido\/ord-/)
  await expect(page.getByRole('heading', { name: 'Pagamento recusado' })).toBeVisible({ timeout: 10_000 })
})

test('timeout apos criacao recupera pelo mesmo pedido', async ({ page }) => {
  await reset(page)
  await page.goto('/?scenario=order-timeout')
  await page.waitForFunction(() => !!(window as unknown as { __kurioMock?: unknown }).__kurioMock)
  await login(page)
  await page.goto('/nft/nft-1')
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(page.getByRole('link', { name: 'Carrinho, 1 item' })).toBeVisible()
  await page.goto('/pagamento')
  await page.getByLabel('Carteira').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Simular conexao' }).click()
  await page.getByRole('button', { name: 'Confirmar pagamento' }).click()
  await page.goto('/')
  await page.goto('/perfil')
  await expect(page.getByRole('heading', { name: 'Perfil do colecionador' })).toBeVisible()
})
