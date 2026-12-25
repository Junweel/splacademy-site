# SPLA Immersive Experience · WOR-5

O protótipo experimental está em [português](index.html) e [inglês](en.html). Sirva a raiz do repositório com um servidor HTTP estático para abri-lo em `/immersive-lab/` ou `/immersive-lab/en.html`.

```sh
python -m http.server 3000
```

## V5 · Dois atos

Use `?replay=1` no início da rota para rever a abertura na mesma sessão. Movimento reduzido, economia de dados, rede lenta, âncora e retorno a uma posição de leitura têm prioridade. Em caso de bloqueio de reprodução ou falta de progresso por quatro segundos, a página fica acessível. Sem JavaScript, o HTML continua disponível. O laboratório conserva o noindex da PR. Nenhuma página institucional participa da inicialização.

**Ato I.** Um diálogo modal nativo em `opening.js` reproduz um único MP4 silencioso com 600 quadros, sem relógio de rolagem. O único controle é Pular, disponível por toque, Tab e Enter. Escape também sai. O primeiro quadro do mesmo corte gera o pôster. O navegador escolhe a orientação inicial e preserva a posição durante a rotação. O vídeo contém a assinatura original com o movimento do quadrado amarelo. `signature.js` mantém o último quadro enquanto a opacidade da janela diminui. O navegador bloqueia o foco e a interação com o site durante a exibição.

**Ato II.** Os textos das cinco seções PT/EN permanecem em HTML. O módulo `story.js` carrega `globe.js` na aproximação à órbita ou no tempo ocioso após uma exibição integral. Se o visitante pular, o globo espera a aproximação. O pôster permanece sem WebGL. Não há GSAP, fixação do palco ou sincronização do texto com o filme nesta versão. Os tutores aparecem na seção já existente de prática conversacional. A arquitetura futura de comunicação continua pendente.

### Direção e limites

A fonte vertical da primeira vista é `cidade-loop.mp4` em 1080×1920. A horizontal é `entrada-16x9.mp4` em 1280×720, a partir do primeiro quadro após o fade de preto. Ela foi ampliada com Lanczos e nitidez moderada para 1920×1080. Não há fonte 4K nativa comprovada dessa tomada. A vista inicial segue o filme do acervo. A localização exata dos prédios dessa tomada não foi certificada. Nenhum quadro do Reel de referência foi usado.

A passagem da avenida à metrópole combina movimento do filme existente e reprojeção fotográfica da foto ISS-67. O deslocamento e a escala dos três recortes de nuvens variam com a profundidade. São camadas de fotografia, sem simulação física de nuvens volumétricas. A câmera orbital é calculada quadro a quadro por interseção de raios com uma esfera. Ela parte de 23,55° S e 46,63° O, recupera a textura da Terra, inclui as luzes DMSP e desloca o eixo para o Atlântico. Os limites de São Paulo e Brasil e as 20 conexões ilustrativas usam a mesma projeção. A passagem da fotografia aérea ao satélite é uma composição artística, sem continuidade métrica entre as câmeras originais.

### Reproduzir o filme

Em uma pasta externa, reúna os arquivos em [créditos e hashes](media/credits.txt). Use o nome `9.jpg` para a Terra, `states.json` e `countries.json` para os limites, `Earthlights_dmsp.jpg` e `ISS-67_City_lights_of_S%C3%A3o_Paulo,_Brazil.jpg` para as imagens noturnas. Os demais insumos estão no repositório. Execute no laboratório com Python, NumPy, opencv-python-headless 4.11.0.86 e FFmpeg com libx264. Os comandos substituem os arquivos derivados.

```sh
bash tools/render.sh /caminho/fontes
mkdir -p /tmp/spla-master
cp media/film/*.mp4 /tmp/spla-master/
bash tools/web-cut.sh /tmp/spla-master
python evidence/v5/verify-film.py
```

A composição final usa os filmes institucionais de 12 s em ambas as orientações, a partir do quadro 174. A passagem de volta à cidade termina antes da revelação da marca. Não se redesenhou o símbolo. As fontes institucionais seguem em avaliação privada, sem comprovação de direitos para publicação. Os [testes e vídeos](EVIDENCIAS.md) permitem revisão independente. A V4 foi preservada no commit `a81af15292e46a8e9c4c6e0c55975ef1ddfe1e83`. A reversão do commit V5 na branch experimental recupera os arquivos anteriores.

## Histórico V4 · WOR-5 e handoff #279

A rolagem parte do filme da Avenida Paulista, separa a linha dos prédios do céu, sobe ao horizonte, atravessa três bancos de nuvens e afasta a câmera do estado de São Paulo até mostrar Brasil, América do Sul e a Terra. A chegada gira o globo em direção ao Atlântico para destacar a curvatura das conexões. Arraste na horizontal, use os botões de rotação ou acione **Voltar a São Paulo**. A abertura usa o filme, o SVG, os tempos e as transições do logotipo da home. Há um botão para pular a abertura e um link para saltar direto ao globo.

O percurso usa composição 2,5D com fotografias e mapas em perspectiva até a passagem para o globo 3D. Não há uma tomada aérea única ou uma reconstrução métrica dos edifícios. As duas máscaras SVG seguem as silhuetas das fotos institucionais. O primeiro plano desce independentemente do horizonte. A fotografia aérea recebeu tratamento de cor de crepúsculo. As nuvens preservam um corredor central e não cobrem toda a tela para trocar de cena.

Os mapas usam a mesma câmera do globo, a 4,32 raios e com campo vertical de 33°, centrada em 23,55° S e 46,63° O. Os três recortes compartilham projeção, centro e escala exponencial. A órbita desloca o centro óptico para o Atlântico. Os 20 arcos amarelos são ilustrativos. Os pontos de controle seguem círculos máximos com elevação senoidal. As malhas são agrupadas em três chamadas de desenho para núcleos, halos e destinos. A renderização ocorre sob demanda, com largura máxima de 640 pixels no buffer. Os modos estáticos preservam o texto e o destino do piloto.

### Ativos e reprodução

As [fontes, licenças e hashes](media/credits.txt) cobrem a fotografia de Marek Ślusarczyk, as nuvens de Thomas Bresson, a imagem da NASA/GSFC e os limites Natural Earth. Para reproduzir os mapas, coloque os originais do horizonte e da Terra como `5.jpg` e `9.jpg`, e os GeoJSON de estados e países como `states.json` e `countries.json` em uma pasta externa. No laboratório execute `python tools/plates.py CAMINHO_DA_PASTA` com NumPy e Pillow. O script verifica os quatro hashes e substitui os WebP derivados.

O módulo local pode ser recompilado com Three.js 0.183.2 e esbuild 0.27.3 disponíveis no projeto via `esbuild vendor/core-entry.js --bundle --minify --format=esm --outfile=vendor/three-globe-core.js`. Não há dependência de API externa durante a navegação.

## Integração e dependências

- A `main` remota foi consultada em `5ce032e` (merge do PR #10). `bf0ff57` versiona o JS compartilhado e aceita as duas âncoras da Marie. `1f86316` corrige os links da home e do 404, mantém o alias da Marie e atualiza o sitemap e a versão. O laboratório usa seus próprios links e scripts, sem depender de `site.js`, das âncoras da Marie ou do sitemap. Seu ponto de partida é `45252d1`, com base comum `32e6fa3`.
- O GitHub Pages foi consultado e usa `main:/`. A rota experimental tem `noindex` e fica fora da navegação institucional. O diff da PR deve se limitar a `immersive-lab/`.
- A referência Montfort Group orientou o ritmo de subida, passagem atmosférica e revelação por rolagem. O domínio consultado e o Linear estavam inacessíveis pela rede do ambiente, então a interpretação se baseou na ordem WOR-5 e no escopo do README original. A fotografia, o filme e a marca vêm do próprio SPLA. O filme e as imagens da Paulista são recursos provisórios para avaliação criativa e de direitos.
- GSAP e ScrollTrigger **3.15.1** são os arquivos já versionados pelo site, sob a [licença padrão do GSAP](https://gsap.com/standard-license/). Uma timeline usa o deslocamento nativo como relógio. Lenis foi avaliado e dispensado para preservar rolagem, âncoras e gestos nativos.
- Three.js **0.183.2** usa WebGL2 e é carregado perto da órbita, após detectar suporte. O módulo local foi empacotado em ESM com esbuild **0.27.3**, usando os exports nomeados em `globe.js` como ponto de entrada. A [licença MIT](vendor/THREE-LICENSE.txt) acompanha o módulo. A textura e o pôster da V4 derivam da imagem NASA/GSFC. As nuvens usam três fotografias de Thomas Bresson sob [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), com [fontes, alterações e hashes dos originais](media/credits.txt).
- O globo renderiza sob demanda, com DPR limitado a 1 em dispositivos de ponteiro impreciso e a 1,5 nos demais. Há pôster estático sem WebGL e durante perda de contexto. A versão estática também funciona sem JavaScript, com movimento reduzido ou economia de dados. A versão inglesa indica que o diagnóstico de destino está em português.

## Evidências e revisão

Consulte [a matriz de testes e as capturas](EVIDENCIAS.md). Para a revisão independente, o ChatGPT pode avaliar a continuidade do percurso e a fidelidade à marca. Claude pode revisar o isolamento da rota, a gestão de recursos WebGL e os casos de regressão.

## Histórico da revisão v3 · handoff #162

O percurso PT/EN mantém origem, desafio corporativo, Marie e Alan, transformação e conversão. Mantivemos o slogan, as assinaturas, o filme e a animação do logotipo. A saída combina o último quadro decodificado, posicionado como o vídeo a 58%, com uma redução gradual de escala da Paulista. A dissolução começa durante a saída da marca. Os enquadramentos de origem continuam distintos.

As fotos locais já incorporam a máscara alfa e o ajuste de cor. A rolagem anima transformação e opacidade. O modo estático dispensa as fotos. Até 720 px o palco deixa de ficar fixo ao chegar à órbita, reservando espaço para o globo antes do texto e dos controles.

As bases oficiais #159 de James permanecem intactas. Geramos WebP de até 640 px de largura com Lanczos, qualidade 87 e proporção original, em caixas 4:7 com object-fit contain. Marie passou de 154.929 para 50.706 bytes e Alan de 2.904.897 para 58.042 bytes. Mantivemos as diferenças de cenário e enquadramento dos originais. Não há simulação de conversa ao vivo. O interesse no piloto leva ao diagnóstico em português, cujo fluxo comercial ainda requer validação.

A licença acima cobre somente as nuvens. A validação de direitos do filme, da Paulista e dos personagens para publicação continua pendente. A revisão se limita ao laboratório na PR #11.
