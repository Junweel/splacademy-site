# Regras para quem altera este site

1. **Letra sempre legível.** O `site.css` foi feito para fundo claro e o `theme-v4.css` deixa as letras claras. Por isso, toda regra que pinta um fundo define também a cor da letra, na mesma regra, inclusive em `::before` e `::after`.
2. **Antes de abrir ou atualizar um PR**, rode `node .github/contraste/verificar.cjs` (a instalação, só na primeira vez, está no topo do arquivo). Ele abre todas as páginas no celular e no computador e falha se alguma letra não puder ser lida (mínimo 4,5; em letra grande, 3). A mesma conferência roda sozinha em cada PR: com ela vermelha, não se publica. Corrija a cor; não afrouxe o mínimo nem esconda o texto da conferência.
3. **Logo.** Use os arquivos de `assets/img/brand/`, iguais ao kit do Brandbook v2.0 (Source Sans 3, pesos 650 e 400). Não redigite o nome nem troque a fonte. O ponto amarelo sobe de baixo do "o" até o topo da letra (`.logo__dot`): preserve essa animação.
4. **Fontes.** Títulos em Space Grotesk, texto em Source Sans 3, rótulos em JetBrains Mono, todas servidas de `assets/fonts/`.
