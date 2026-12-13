# Evidências · revisão v3 · 13/12/2026

[Vídeo 390 × 844](evidence/v3/pt-390-844-normal.webm) · [Vídeo 1440 × 900](evidence/v3/pt-1440-900-normal.webm) · [Quadros mobile](evidence/v3/mobile.jpg) · [Quadros desktop](evidence/v3/desktop.jpg)

## Regressão a partir de 5c60cd3

[42 execuções](evidence/v3/matrix.log) em Chromium 156.0.8078.79 headless, Playwright 1.62.1, axe-core 4.10.3. PT e EN em 320×568, 390×844, 430×932, 568×320, 844×390, 932×430 e 1440×900. Cada dimensão foi testada com WebGL2 por SwiftShader, movimento reduzido e contexto WebGL bloqueado, separadamente.

- Nenhuma violação automática do axe, erro de página ou resposta HTTP de erro. Sem largura excedente, texto fora dos limites do documento ou colisões de texto detectadas. O teste usa retângulos de linhas com tolerância de 2 px na horizontal e 4 px na vertical, exceto o atalho oculto. Páginas baixas continuam permitindo rolagem vertical.
- Com WebGL, o teste aguardou a inicialização e acionou giro e retorno. [Seis testes adicionais](evidence/v3/static.log) conferiram pôster e destino do CTA em 320×568 sem JS, com Save-Data e sem WebGL. Nenhum formulário enviado.
- A matriz usa sessão sem abertura. LCP observado de 144 a 588 ms, CLS máximo 0,047, transferência de 613.991 a 1.920.433 bytes. Servidor HTTP local, cache de contexto novo, sem limitação artificial de rede. Amostras individuais sujeitas à concorrência no host.
- Não houve teste físico em Android ou Safari/iOS. A revisão de quadros e o axe não substituem a avaliação de acessibilidade e fluidez em aparelhos reais.

## Percurso gravado em português

O filme original é reproduzido sem som. A gravação WebM do Playwright inclui a abertura, rolagem programática até o CTA e pausa final. O desktop é gravado em 960×600. [Medições brutas](evidence/v3/film.log) incluem a soma de transferSize da navegação e recursos, independente do tamanho do WebM. O LCP antes da rolagem é openingLcp. O campo lcp pode continuar mudando durante a rolagem programática sem entrada física. CLS acumula deslocamentos sem interação recente. Os intervalos entre callbacks de requestAnimationFrame cobrem 15,5 s de rolagem, sujeitos ao custo da captura e da renderização por software.

| Janela | Bytes | LCP pré-rolagem (ms) | CLS | Intervalos | Acima de 50 ms¹ | p95 (ms) | Máx. (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| pt-390-844-normal | 4.284.797 | 9272 | 0.00000 | 925 | 0 | 17 | 50 |
| pt-1440-900-normal | 5.451.621 | 9412 | 0.00000 | 545 | 10 | 50 | 100 |

¹ Limiar de 50,1 ms para acomodar arredondamento. A entrada cinematográfica prolonga o LCP em relação às sessões sem filme. A dissolução conecta tomadas diferentes. Os intervalos longos indicam risco de solavancos, sobretudo com GPU emulada.

## Reprodução

Com Playwright 1.62.1 e axe-core 4.10.3 disponíveis no Node, Chromium em /usr/bin/chromium e FFmpeg do Playwright disponível, sirva a raiz do repositório com `python3 -m http.server 3000 --bind 127.0.0.1`. Em outro terminal execute os comandos abaixo. Neste ambiente usamos FFmpeg do sistema no caminho esperado pelo Playwright.

```sh
cd immersive-lab/evidence/v3
node check.cjs >matrix.log
node static.cjs >static.log
node check.cjs --record >film.log
```

---

# Histórico v1 · WOR-5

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
