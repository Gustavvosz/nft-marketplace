# Arquitetura

## Visao geral

O projeto e uma aplicacao React/TypeScript com Vite e TanStack Router. Os dados podem ser obtidos de uma API real ou de mocks locais controlados por MSW.

## Camadas

- `src/api`: tipos compartilhados, cliente Axios e endpoints HTTP.
- `src/lib`: sessao, carrinho de visitante, estado externo, formatacao, anuncios e realtime.
- `src/features`: hooks de carrinho, favoritos, autenticacao e catalogo.
- `src/components`: shell da aplicacao e componentes de interface reutilizaveis.
- `src/routes`: rotas geradas pelo TanStack Router.
- `src/mocks`: banco persistido em `localStorage`, cenarios, handlers MSW e eventos Socket.IO.

## Estado assíncrono

TanStack Query centraliza consultas e mutations. Consultas usam cache de 30 segundos e tentam novamente somente falhas transitorias. Mutations nao fazem retry automaticamente.

## Sessao

O token, o usuario e a expiracao sao persistidos no `localStorage`. Axios envia o token no header Authorization. A sessao expirada limpa o estado local e preserva o destino original das rotas privadas.

## Mocking

O ambiente usa MSW no browser por padrao. O controle por cenarios esta em `src/mocks/scenarios.ts`. Os cenarios podem ser ativados pela query string `?scenario=<id>` ou pela API local `window.__kurioMock`.

## Tempo real

O cliente Socket.IO usa o caminho `/socket.io/` e autentica com `session:auth`. O servidor mock registra o usuario da conexao e envia atualizacoes de NFT a todos e atualizacoes de pedido apenas ao proprietario.

## Componentes

Os componentes base seguem o padrao visual do shadcn: `cva` para variantes, `@radix-ui/react-slot` para composicao e utilitarios Tailwind.

## Build e deploy

O build gera arquivos estaticos em `dist/`. `vercel.json` redireciona todas as rotas para `index.html`, permitindo navegação SPA do TanStack Router.

## Contratos REST

Os endpoints ficam centralizados em `src/api/endpoints.ts`; o transporte usa Axios em `src/api/http.ts`. Os valores ETH sao strings decimais e os calculos usam Decimal.js. Erros HTTP sao convertidos em `ApiError`.

As mutations de carrinho invalidam ou atualizam o cache de usuario. Favoritos usam atualizacao otimista com rollback. A cotacao de cada carrinho usa a query key `['quote', uid, items, coupon]`.

## Eventos Socket.IO

O mock intercepta conexoes em qualquer host no caminho `/socket.io/`. `session:auth` associa o token ao userId; `nft.updated` e enviado a todas as conexoes; `order.updated` somente ao proprietario.

O cliente tolera duplicatas e eventos com versao menor. Reconexoes invalidam consultas para reconciliacao via REST.
