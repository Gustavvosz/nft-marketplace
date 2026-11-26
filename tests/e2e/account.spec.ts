import { test, expect } from '@playwright/test'

async function reset(page: import('@playwright/test').Page) {
  await page.goto('/')
  await page.evaluate(async () => {
    const mock = (window as unknown as { __kurioMock?: { reset: (id?: string) => Promise<void>; setScenario: (id: string) => string } }).__kurioMock
    await mock?.reset('default')
    localStorage.clear()
  })
  await page.reload()
}

test('cadastro valida conflito e login/logout trocam usuario', async ({ page }) => {
  await reset(page)
  await page.goto('/register')
  await page.getByLabel('Nome de usuario').fill('ana')
  await page.getByLabel('E-mail').fill('ana@kurio.dev')
  await page.getByRole('textbox', { name: 'Senha', exact: true }).fill('Kurio@123')
  await page.getByLabel('Confirmar senha').fill('Kurio@123')
  await page.getByRole('button', { name: 'Criar perfil' }).click()
  await expect(page.getByText(/ja cadastrado|ja em uso/i).first()).toBeVisible()

  await page.goto('/login')
  await page.getByLabel('E-mail').fill('ana@kurio.dev')
  await page.getByRole('textbox', { name: 'Senha', exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByText('Ana Souza')).toBeVisible()
  await page.getByRole('button', { name: 'Sair' }).click()
  await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible()
})

test('sessao expirada redireciona rota privada preservando destino', async ({ page }) => {
  await reset(page)
  await page.goto('/login?scenario=session-expired')
  await page.waitForFunction(() => !!(window as unknown as { __kurioMock?: unknown }).__kurioMock)
  await page.getByLabel('E-mail').fill('ana@kurio.dev')
  await page.getByRole('textbox', { name: 'Senha', exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.waitForTimeout(8500)
  await page.goto('/perfil')
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByText(/sessao expirou/i)).toBeVisible({ timeout: 10_000 })
})
