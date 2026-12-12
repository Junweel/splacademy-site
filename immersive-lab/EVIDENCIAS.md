# Evidências de teste · WOR-5

Testes no Chromium 156.0.8078.79 headless com Playwright 1.58.2. Perfil desktop de 1440 × 900 e perfil Pixel 7 emulado, com entrada de toque via CDP e rotação para 787 × 393. O WebGL foi executado pelo SwiftShader. A referência é a home em `5ce032e`, servida localmente a partir de um arquivo Git separado.

## Capturas

[Home de referência no desktop](evidence/baseline-desktop.webp) · [Home de referência no mobile](evidence/baseline-mobile.webp) · [Abertura e marca](evidence/logo-desktop.webp)

![Paulista, nuvens e órbita no desktop](evidence/percurso-desktop.webp)

![Paulista, nuvens e órbita no mobile](evidence/percurso-mobile.webp)

[Globo após girar a tela](evidence/orbit-landscape.webp) · [Pôster sem WebGL](evidence/fallback-no-webgl.webp) · [Inglês com movimento reduzido](evidence/reduced-motion-en.webp)

## Verificações automatizadas

| Caso | Verificação |
| --- | --- |
| Abertura | Vídeo decodificou nos dois formatos de viewport. A abertura completa aplicou o desfoque e o deslocamento do logo no desktop. No mobile, o botão de pular liberou a página. Rejeitar `play()` manteve a navegação disponível. |
| Percurso | Âncoras levaram às nuvens e à órbita. O módulo Three.js ficou fora da carga inicial. |
| Globo | Arraste com mouse e toque alterou os pixels renderizados. Espaço acionou a rotação e Enter restaurou a imagem inicial de São Paulo. A mudança para paisagem manteve o globo dentro da tela. |
| Fallbacks | Link direto à órbita sem WebGL exibiu o pôster. A versão inglesa em movimento reduzido manteve a cena estática. Sem JS, o diagnóstico continuou disponível. |
| Rede | Perfil com 300 ms de latência, 400 kbit/s de download e `Save-Data` exibiu a versão estática, pulou a abertura e evitou os recursos WebGL. |
| Acessibilidade | Axe com regras WCAG 2.0 A/AA e 2.1 AA não apontou violações nos estados testados da órbita, em desktop e mobile. A navegação por teclado e o link de salto foram exercitados. |

## Amostra de desempenho

| Perfil e ponto da coleta | LCP (ms) | Soma de shifts sem entrada recente | Transferência | Recursos |
| --- | ---: | ---: | ---: | ---: |
| Home de referência, desktop | 588 | 0,0060 | 4,24 MB | 21 |
| Laboratório após abertura, desktop | 312 | 0,0026 | 4,22 MB | 17 |
| Laboratório até a órbita, desktop | 312 | 0,0101 | 4,76 MB | 21 |
| Home de referência, mobile emulado | 264 | 0,0000 | 3,08 MB | 20 |
| Laboratório após pular abertura em reprodução, mobile emulado | 168 | 0,0000 | 3,05 MB | 17 |
| Laboratório até a órbita, mobile emulado | 168 | 0,0110 | 3,77 MB | 22 |

Abertura e órbita usam mídia diferente da home por etapas e os resultados são de uma execução local com cache frio. O LCP é o valor do observador no Chromium, sem equivaler ao tempo para concluir a abertura. O maior evento observado na sequência da órbita foi de 336 ms no desktop e 128 ms no perfil mobile. A amostra não constitui INP de campo. A GPU física, o Safari/iOS e a experiência em rede móvel real seguem sem validação.

## Reprodução

Com o laboratório em `localhost:3000`, sirva um checkout de `5ce032e` em `localhost:3001`. O teste usa Chromium instalado e grava as capturas e as amostras de desempenho.

```sh
npm install --prefix /tmp/wor5-tests --cache /tmp/wor5-npm playwright-core@1.58.2 @axe-core/playwright@4.11.1
NODE_PATH=/tmp/wor5-tests/node_modules node immersive-lab/evidence/browser-check.cjs
```

Para mudar URLs, binário e pasta de saída, use `WOR5_LAB`, `WOR5_BASELINE`, `WOR5_CHROMIUM` e `WOR5_OUTPUT`.
