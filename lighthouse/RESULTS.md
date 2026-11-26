# Lighthouse

Mediana de tres execucoes em 26/11/2026.

| Perfil | Pagina | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Desktop | Inicio | 99 | 100 | 96 | 92 | 0.96 s | 0.0001 | 0 ms |
| Desktop | Detalhe | 82 | 100 | 96 | 92 | 0.99 s | 0.3445 | 4.5 ms |
| Mobile | Inicio | 81 | 100 | 96 | 92 | 3.66 s | 0 | 379.5 ms |
| Mobile | Detalhe | 82 | 100 | 96 | 92 | 3.57 s | 0 | 336.5 ms |

Os relatorios HTML e JSON correspondentes estao nas pastas `desktop/` e `mobile/`.

## Pontos abaixo das metas

- Performance mobile no inicio e detalhe: o mock MSW/Socket.IO e o banco em memoria sao incluidos no bundle de demonstracao. Emulacao mobile, LCP e TBT ainda podem ser reduzidos com code splitting mais agressivo e precache das fontes/imagens.
- Performance desktop do detalhe e CLS: o conteudo depende da API antes da montagem completa. O skeleton reservado nao elimina completamente o deslocamento em navegacao direta; uma area reservada mais estreita e preload da imagem principal devem reduzir o CLS.
- Best Practices e SEO ficaram em 96/92 em todas as medicoes. As causas devem ser revistas nos detalhes dos relatórios antes da entrega final.
