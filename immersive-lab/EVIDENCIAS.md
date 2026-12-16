# SPLA · V5 · revisão privada de dois atos

## Filmes e gravações completas

| Dispositivo | Filme Full HD servido | Primeiro quadro | Sessão Playwright com entrada no Ato II |
|---|---|---|---|
| Vertical | [1080×1920](media/film/portrait.mp4) | [WebP](media/film/portrait.webp) | [390×844](evidence/v5/pt-390-844-normal.webm) |
| Horizontal | [1920×1080](media/film/wide.mp4) | [WebP](media/film/wide.webp) | [1440×900 gravado em 960×600](evidence/v5/pt-1440-900-normal.webm) |

Para avaliar nitidez use os filmes MP4. O Playwright faz outra compressão ao registrar a página. As sessões WebM incluem 25 segundos de reprodução autônoma, a dissolução, a leitura simulada do segundo ato e o globo. A primeira entrada é silenciosa. Use `?replay=1` no início da página para repetir.

## Verificação técnica

- [Abertura](evidence/v5/opening.log). Botão acessível por Enter, Escape, axe no diálogo, sessão já vista, rotação, preferência de movimento, economia de dados, acesso por âncora e falha do vídeo. A gravação verifica o fim do vídeo com 600 quadros, a posição de rolagem e a ausência de menus, cartões, personagens ou formulários no diálogo modal.
- [Conteúdo](evidence/v5/content.log). Comparação dos textos das cinco seções PT/EN e dos arquivos originais com `a81af15`. [Qualidade dos filmes](evidence/v5/quality.log). Comparação com o primeiro quadro e os últimos 80 quadros da assinatura original, na mesma cadência. A diferença métrica inclui compressão e redimensionamento. [Proveniência](media/credits.txt) e [SHA-256](evidence/v5/sha256.txt).
- [Matriz de 42 casos](evidence/v5/matrix.log). Português e inglês em 320×568, 390×844, 430×932, 568×320, 844×390, 932×430 e 1440×900. Modos normal, movimento reduzido e WebGL bloqueado. A leitura direta dispensa o filme. O teste compara retângulos de texto com tolerâncias de 2 e 4 px, limites do documento, largura, erros HTTP e violações automáticas do axe.
- [Seis casos adicionais](evidence/v5/static.log). Acesso ao pôster e destino do CTA em PT e EN sem JS, com Save-Data e sem WebGL. [Globo](evidence/v5/orbit.log). Arraste, teclado, retorno, perda e recuperação do contexto, troca de preferência e redimensionamento.

- [Pacote privado](evidence/v5/portable.log). A abertura e o globo foram testados por HTTP com os arquivos do pacote.

## Comparação local

Chromium 156 headless, SwiftShader, Playwright 1.62.1 e axe-core 4.10.3. Uma sessão gravada por tamanho, sem simulação de rede móvel. Na V4 o deslocamento move o filme. Na V5 o deslocamento começa depois da assinatura e mede a navegação institucional. Os intervalos entre callbacks de animação cobrem os mesmos 15,5 s de rolagem, com cargas de trabalho distintas. A perda de quadros do vídeo vem de getVideoPlaybackQuality e é reportada separadamente.

| Versão e largura | LCP até a rolagem | CLS | Bytes | Intervalos >50,1 ms | p95 | Máximo | Quadros de vídeo descartados |
|---|---:|---:|---:|---:|---:|---:|---:|
| V4 · 390 px | 9.244 ms | 0.0000 | 5.121.251 | 1/904 | 17 ms | 67 ms | — |
| V5 · 390 px | 600 ms | 0.0000 | 14.384.458 | 0/930 | 17 ms | 33 ms | 9/600 |
| V4 · 1440 px | 9.424 ms | 0.0000 | 6.288.248 | 26/620 | 50 ms | 100 ms | — |
| V5 · 1440 px | 472 ms | 0.0019 | 14.356.977 | 1/922 | 17 ms | 100 ms | 4/600 |

[Registros V4](evidence/v4/film.log) · [Registros V5](evidence/v5/film.log) · [V5 antes do preparo ocioso](evidence/v5/before-idle.log). A transferência de recursos usa Resource Timing. O LCP mede a pintura do maior elemento observado, sem indicar que o visitante já terminou o filme. O acesso imediato continua disponível ao pular. O arquivo Full HD aumenta o volume de dados na primeira sessão. A medição tem ruído de CPU e captura.

Sem reprodução, o intervalo de LCP foi de 152 a 1.328 ms. A transferência variou entre 745.762 e 1.545.110 bytes.

### Reprodução e revisão

Sirva a raiz com `python3 -m http.server 3000 --bind 127.0.0.1`. Com Chromium em /usr/bin/chromium, FFmpeg do Playwright, Node e dependências descritas acima, execute no laboratório.

```sh
python evidence/v5/content.py
python evidence/v5/verify-film.py
node evidence/v5/opening.cjs
node evidence/v5/check.cjs
node evidence/v5/static.cjs
node evidence/v5/orbit.cjs
node evidence/v5/check.cjs --record
```

A revisão de Joël e Maple deve considerar a leitura da avenida, a transição da malha urbana à fotografia orbital e o instante da assinatura. Para a revisão técnica posterior de Claude, conferir isolamento dos atos, acesso sem JavaScript, rede móvel, memória e perda de contexto. A validação de dispositivos físicos e Safari/iOS, a liberação dos ativos institucionais e as aprovações criativa e técnica permanecem pendentes.

---

# Evidências · V4 · WOR-5 · 16/12/2026

[Vídeo mobile](evidence/v4/pt-390-844-normal.webm) · [Vídeo desktop](evidence/v4/pt-1440-900-normal.webm) · [Quadros mobile](evidence/v4/mobile.jpg) · [Quadros desktop](evidence/v4/desktop.jpg)

## Comparação com f39651f

Chromium 156.0.8078.79 em modo headless com SwiftShader, Playwright 1.62.1, axe-core 4.10.3. Cada gravação inclui a abertura original e 15,5 segundos de rolagem programática até o CTA. A V4 percorre mais distância no mesmo intervalo. Os resultados da V3 são os registros da revisão anterior. Uma amostra por janela, sob carga variável, sem aparelho físico.

| Versão e janela | LCP antes da rolagem | CLS | Bytes transferidos | Intervalos >50,1 ms | p95 | Máximo |
|---|---:|---:|---:|---:|---:|---:|
| V3 · 390×844 | 9.272 ms | 0 | 4.284.797 | 0/925 | 17 ms | 50 ms |
| V4 · 390×844 | 9.244 ms | 0 | 5.121.251 | 1/904 | 17 ms | 67 ms |
| V3 · 1440×900 | 9.412 ms | 0 | 5.451.621 | 10/545 | 50 ms | 100 ms |
| V4 · 1440×900 | 9.424 ms | 0 | 6.288.248 | 26/620 | 50 ms | 100 ms |

[Dados V3](evidence/v3/film.log) · [Dados V4](evidence/v4/film.log). A soma de transferSize considera navegação e recursos. A métrica openingLcp é anterior à rolagem. O LCP final do log continua a receber candidatos durante a automação. A marca animada foi o último candidato observado durante a abertura móvel. O tempo de entrada permanece elevado com o filme. Os novos mapas, horizonte e textura aumentaram a transferência em cerca de 0,84 MB. O p95 permaneceu igual, com mais intervalos lentos no desktop. Ainda há risco de solavancos. O vídeo é silencioso como a abertura.

## Regressão

- [Matriz Playwright e axe](evidence/v4/matrix.log). 42 combinações de PT/EN, sete janelas (320×568, 390×844, 430×932, 568×320, 844×390, 932×430, 1440×900) e três modos (normal, movimento reduzido, WebGL bloqueado). Sem violações automáticas, colisões de texto, saída dos limites do documento, erros HTTP ou rolagem horizontal detectados. O teste de linhas tolera interseções de até 2 px horizontais e 4 px verticais. A matriz pula a abertura e utiliza servidor local.
- [Seis regressões estáticas](evidence/v4/static.log). Pôster e CTA em PT e EN sem JavaScript, sem WebGL e com Save-Data. Nenhum formulário enviado.
- [Trajetória](evidence/v4/flight.log). 61 posições em cada uma de cinco janelas. O teste mede a coincidência de centros em até 1,5 px, o afastamento sem reversão dentro da tolerância de 2 px, a exposição das camadas e a largura do documento. As imagens de satélite usam o mesmo eixo óptico. A transição urbana é uma composição fotográfica.
- [Globo](evidence/v4/orbit.log). Arraste, teclado, retorno à origem, perda e restauração do contexto, troca de preferência de movimento e redimensionamento. [Pacote portátil](evidence/v4/portable.log) verificado após extração via HTTP local. O navegador gerenciado bloqueia file://.
- A conferência visual cobre amostras dos vídeos. Safari/iOS, Android físico, licenças dos ativos institucionais e aprovação de Joël e Maple permanecem pendentes.

## Reproduzir

Sirva a raiz com `python3 -m http.server 3000 --bind 127.0.0.1`. Com as versões acima, Chromium em /usr/bin/chromium e FFmpeg disponível para o Playwright, use outro terminal.

```sh
cd immersive-lab/evidence/v4
node check.cjs
node static.cjs
node flight.cjs
node orbit.cjs
node check.cjs --record
```

---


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
