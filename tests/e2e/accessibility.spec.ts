import { test, expect } from '@playwright/test'

test('login suporta teclado e associa mensagens de formulario', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('link', { name: 'Ir para o conteudo' }).focus()
  await expect(page.getByRole('link', { name: 'Ir para o conteudo' })).toBeFocused()
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByText('Informe um e-mail valido')).toBeVisible()
  await expect(page.getByText('Informe a senha')).toBeVisible()
})

test('registracao valida campos e nao envia dados vazios', async ({ page }) => {
  await page.goto('/register')
  await page.getByRole('button', { name: 'Criar perfil' }).click()
  await expect(page.getByText('Informe ao menos 3 caracteres')).toBeVisible()
  await expect(page.getByText('Informe um e-mail valido')).toBeVisible()
})
