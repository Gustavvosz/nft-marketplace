# Kurio NFT Marketplace

Marketplace de NFTs construido com React, TypeScript, Vite, TanStack Router/Query e MSW.

## Requisitos

- Node.js 22+
- npm

## Instalacao

```bash
npm install
npm run dev
```

A aplicacao fica disponivel em `http://localhost:5173`.

## Scripts

```bash
npm run dev
npm run build
npm run lint
npm run preview
npm run test:e2e
npm run test:e2e:ui
npx playwright install chromium
```

## Credenciais ficticias

- `ana@kurio.dev` / `Kurio@123`
- `bruno@kurio.dev` / `Kurio@456`

Os dados sao simulados e persistidos no `localStorage`.

## Cenarios de teste

Use a query string `?scenario=<id>`, por exemplo:

- `?scenario=slow`
- `?scenario=server-error`
- `?scenario=price-change`
- `?scenario=sold-out`
- `?scenario=session-expired`
- `?scenario=payment-declined`
- `?scenario=out-of-order`
- `?scenario=offline`

Os IDs completos estao em `src/mocks/scenarios.ts`.

## Testes

```bash
npm run build
npx playwright install chromium
npm run test:e2e
```

Os testes usam o build de producao via Vite Preview.

## Deploy na Vercel

1. Importe o repositorio na Vercel.
2. Configure o build command como `npm run build`.
3. Configure o output directory como `dist`.
4. Mantenha `VITE_USE_MOCKS=true` para testar os dados simulados.

O arquivo `vercel.json` inclui o rewrite necessario para as rotas SPA.

## Deploy permanente no GitHub Pages

O workflow `.github/workflows/deploy-pages.yml` publica o branch `main` em GitHub Pages com:

```bash
GITHUB_ACTIONS=true npm run build
```

A URL publicada segue o formato `https://<usuario>.github.io/nft-marketplace/`. O build usa `/nft-marketplace/` como base e o mock worker usa o mesmo prefixo.

## Auditoria Lighthouse

Com o preview rodando em `http://127.0.0.1:4173`:

```bash
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
npm run audit:lighthouse
```

Repita a auditoria tres vezes para registrar a mediana e altere o preset para `mobile` no arquivo `lighthouse.config.cjs` ao auditar a versao mobile.

## Contratos REST

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/session`, `POST /api/auth/logout`
- `GET /api/nfts`, `GET /api/nfts/:id`
- `GET/PUT/DELETE /api/favorites[/:nftId]`
- `GET/POST/PATCH/DELETE /api/cart` e `/api/cart/items/:nftId/:editionId`
- `PUT/DELETE /api/cart/coupon`
- `POST /api/quote`
- `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`
- `GET/PUT /api/profile`, `PUT /api/profile/password`
- `GET/POST/PUT /api/wallets`

Erros seguem `{ code, message, fieldErrors?, details? }`. Pedidos usam `Idempotency-Key`; reutilizar a chave com dados diferentes gera conflito.

## Reset e cenarios

No console do navegador:

```js
window.__kurioMock?.reset('default')
window.__kurioMock?.setScenario('slow')
```

Os cenarios podem ser ativados por `?scenario=<id>`. O reset restaura NFTs, usuarios, carteiras, carrinhos, favoritos e pedidos.
