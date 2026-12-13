# SPLA Immersive Experience · WOR-5

O protótipo experimental está em [português](index.html) e [inglês](en.html). Sirva a raiz do repositório com um servidor HTTP estático para abri-lo em `/immersive-lab/` ou `/immersive-lab/en.html`.

```sh
python -m http.server 3000
```

A composição parte da Avenida Paulista ao crepúsculo. A rolagem sobe o enquadramento, atravessa duas camadas de nuvens e aproxima o globo, inicialmente centrado em São Paulo. Arraste na horizontal, use os botões de rotação ou acione **Voltar a São Paulo**. A abertura usa o filme, o SVG, os tempos e as transições do logotipo da home. Há um botão para pular a abertura e um link para saltar direto ao globo.

## Integração e dependências

- A `main` remota foi consultada em `5ce032e` (merge do PR #10). `bf0ff57` versiona o JS compartilhado e aceita as duas âncoras da Marie. `1f86316` corrige os links da home e do 404, mantém o alias da Marie e atualiza o sitemap e a versão. O laboratório usa seus próprios links e scripts, sem depender de `site.js`, das âncoras da Marie ou do sitemap. Seu ponto de partida é `45252d1`, com base comum `32e6fa3`.
- O GitHub Pages foi consultado e usa `main:/`. A rota experimental tem `noindex` e fica fora da navegação institucional. O diff da PR deve se limitar a `immersive-lab/`.
- A referência Montfort Group orientou o ritmo de subida, passagem atmosférica e revelação por rolagem. O domínio consultado e o Linear estavam inacessíveis pela rede do ambiente, então a interpretação se baseou na ordem WOR-5 e no escopo do README original. A fotografia, o filme e a marca vêm do próprio SPLA. O filme e as imagens da Paulista são recursos provisórios para avaliação criativa e de direitos.
- GSAP e ScrollTrigger **3.15.1** são os arquivos já versionados pelo site, sob a [licença padrão do GSAP](https://gsap.com/standard-license/). Uma timeline usa o deslocamento nativo como relógio. Lenis foi avaliado e dispensado para preservar rolagem, âncoras e gestos nativos.
- Three.js **0.183.2** usa WebGL2 e é carregado perto da órbita, após detectar suporte. O módulo local foi empacotado em ESM com esbuild **0.27.3**, usando os exports nomeados em `globe.js` como ponto de entrada. A [licença MIT](vendor/THREE-LICENSE.txt) acompanha o módulo. A textura e o pôster foram rasterizados a partir de `world-atlas@2.0.2/land-110m.json`, com contornos [Natural Earth 1:110m, domínio público](https://www.naturalearthdata.com/about/terms-of-use/). O WebP de nuvens é procedural.
- O globo renderiza sob demanda, com DPR limitado a 1 em dispositivos de ponteiro impreciso e a 1,5 nos demais. Há pôster estático sem WebGL e durante perda de contexto. A versão estática também funciona sem JavaScript, com movimento reduzido ou economia de dados. A versão inglesa indica que o diagnóstico de destino está em português.

## Evidências e revisão

Consulte [a matriz de testes e as capturas](EVIDENCIAS.md). Para a revisão independente, o ChatGPT pode avaliar a continuidade do percurso e a fidelidade à marca. Claude pode revisar o isolamento da rota, a gestão de recursos WebGL e os casos de regressão.

## Revisão v2 — handoff #154, #157–#159
Cinco cenas PT/EN: origem, desafio corporativo, Marie e Alan, transformação, conversão. Bases estáticas oficiais de James (#159): 04-marie-base-ao-vivo-v2-fundo-novo.jpg e 05-alan-quadro-chave-v3-cor-alinhada.png. Sem motor Ditto/6c ou demonstração ao vivo no site. Alan original é pesado; otimizar WebP antes de aprovação. Uso experimental; direitos comerciais ainda a validar.
Suavização numérica, pré-carga ociosa após abertura, entrada e saída de três camadas mascaradas com proporção preservada. A textura procedural anterior continua provisória: NÃO são três fotos independentes. Substituir por camadas fotográficas/render aprovadas, com licença documentada. Dissolução do último quadro decodificado para foto: mitigação C4, não continuidade de câmera comprovada. CTA indica piloto e reutiliza contato/diagnóstico existente: confirmar fluxo B2B. Assinatura institucional junto ao slogan autorizado. Logo preservado. Testes de EVIDENCIAS.md são v1; repetir regressão completa, 320/390/430 px, paisagem, Android real, Safari/iOS e desktop, contraste, CTA, reduced motion, Save-Data, no-JS, WebGL, LCP/CLS e frame timing. Sem merge/deploy.
