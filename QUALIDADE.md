# Padrão de qualidade

Uma seção só está pronta quando passa por todos os itens que se aplicam a ela. As cores, fontes e formas ficam no `DESIGN.md`. As informações do negócio ficam no `PRODUCT.md`.

Durante os testes, dados de exemplo e botões sem link são permitidos, desde que fique claro que são provisórios. Antes do lançamento, siga também a parte 8.

## 1. Papel na viagem

- [ ] Em uma frase, dá para dizer o que a pessoa entende ou faz nesta seção.
- [ ] A entrada e a saída combinam com a viagem do apartamento ao mar.
- [ ] Há no máximo **um** momento marcante. O resto é calmo e fácil de ler.
- [ ] A animação ajuda a entender ou sentir algo. Se só atrasa, sai.
- [ ] A tela só fica presa quando isso faz diferença. Perto de informações importantes, fica por até **0,8 tela no computador**. **No celular e no tablet com um cartão por linha, não prende.**

## 2. Caminhos

- [ ] Se a seção está no menu, o link leva direto ao conteúdo **pronto para usar**, não ao começo de uma animação. Isso vale desde a **primeira imagem** após o clique.
- [ ] Abrir o link direto em uma nova aba leva ao mesmo lugar.
- [ ] O menu pequeno não cobre a ação principal nem o item com foco. Se for preciso, use `data-quiet`, como nos cartões.
- [ ] O menu pequeno só ganha um novo link se ele for essencial e couber em 320 px.

## 3. Visual

- [ ] Usa só as cores, fontes, cantos e espaços do `DESIGN.md`. Um valor novo que será reutilizado entra primeiro no guia.
- [ ] Cada parte tem **um** destaque claro, e o resto fica mais discreto. Nos cartões, é o nome.
- [ ] Números e letras finas continuam fáceis de ler no tamanho real. Nomes longos e curtos foram testados.
- [ ] O título principal segue a Regra da Mistura, sem texto pequeno acima dele.
- [ ] Os novos botões são retos e em maiúsculas.
- [ ] Textos de leitura têm 16 px, e informações de apoio, pelo menos 14 px. Só etiquetas curtas e o menu do computador podem ter 13 px.
- [ ] O contraste é de pelo menos **4,5:1** nos textos e **3:1** nos textos grandes. Sobre fotos, vale o ponto mais difícil de ler.
- [ ] As fotos não ficam esticadas e não fazem a página pular ao carregar. As fotos curvas são a única exceção à forma normal.

## 4. Telas e toque

- [ ] Funciona em **320, 360, 390, 430, 820, 1101, 1440 e 1920 px** de largura, sem cortes nem rolagem para os lados.
- [ ] Textos longos e zoom de 200% não escondem nada.
- [ ] As áreas de toque têm pelo menos **44 × 44 px** e não ficam umas sobre as outras.
- [ ] Nada importante depende de passar o mouse.
- [ ] Botões fixos não cobrem o conteúdo. No mapa, os marcadores ficam longe dos botões e podem ser tocados um a um.

## 5. Teclado e leitor de tela

- [ ] Dá para usar tudo só com o teclado, em uma ordem que faz sentido.
- [ ] O foco fica sempre visível e nunca vai para algo escondido ou fora da tela.
- [ ] Ao abrir um menu ou uma ficha, o foco vai para dentro. Ao fechar, volta para onde estava. **Esc** fecha.
- [ ] Se um menu cobre a tela, o conteúdo atrás dele fica inativo.
- [ ] Botões só com ícone têm nome. Fotos importantes têm descrição, e as decorativas são ignoradas pelo leitor de tela.

## 6. Movimento e falhas

- [ ] Botões respondem em 140 a 250 ms. O que sai é mais rápido do que o que entra.
- [ ] Se um efeito não aparece bem em uma tela, essa tela mostra o conteúdo pronto.
- [ ] Quando um desenho substitui uma foto, não há salto de nitidez, cor ou posição, nem em telas de alta definição. As bordas foram conferidas com ampliação.
- [ ] Tudo o que parece pronto já aceita cliques.
- [ ] Se a pessoa muda de direção no meio do movimento, ele continua de onde está, sem pulos.
- [ ] Com movimento reduzido, o conteúdo aparece pronto, sem grandes movimentos nem cliques extras.
- [ ] Sem 3D ou se algo não carregar, as informações continuam disponíveis e a pessoa sabe o que fazer.
- [ ] Animações constantes param quando saem da tela.

## 7. Conferência final

- [ ] Ver capturas no computador, tablet e celular, incluindo a entrada, o meio e a saída das animações.
- [ ] Testar todos os caminhos com mouse, toque e teclado, e também com movimento reduzido.
- [ ] Conferir se não há erros no navegador e se a checagem do Impeccable não trouxe problemas novos. Alarmes falsos precisam de uma explicação.
- [ ] Conferir se as seções vizinhas e os atalhos continuam funcionando.
- [ ] Testar em um celular de verdade. Um teste simulado não confirma a velocidade, os gestos com dois dedos nem o funcionamento no Safari.
- [ ] Anotar no resumo da entrega o que não foi testado.

## 8. Antes do lançamento

- [ ] Nomes, preços, notas, números, fotos e locais são reais e foram confirmados. Sem uma nota real, não há estrelas.
- [ ] Os dados do mapa e dos cartões são os mesmos.
- [ ] Todos os botões funcionam. Se a reserva termina em outro site, isso fica claro antes do clique.
- [ ] Frases sobre distância, vista ou acesso valem para todos os apartamentos que elas mencionam.
- [ ] Foi decidido se o mapa mostra o endereço exato ou só a região.

## Exemplos no site

| O quê | Onde ver |
| --- | --- |
| Atalho que abre o conteúdo pronto | `.stays-anchor`, em `index.html` e `css/style.css` |
| Menu que não atrapalha os botões | `js/bar.js` |
| Foco dentro de um menu de tela cheia | `js/menu.js` |
| Foco ao abrir e fechar uma ficha | `openApt` e `closePanel`, em `mapa.html` |
| Marcadores longe dos botões e uns dos outros | `cityView` e `spreadPins`, em `mapa.html` |
