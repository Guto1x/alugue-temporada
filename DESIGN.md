---
name: Aluguel Temporada
description: Do apartamento ao mar, em uma viagem envolvente e surpreendente
colors:
  deep: "#06191b"
  deep-hover: "#17383b"
  cream: "#fff0d2"
  paper: "#fbf8f1"
  sand: "#f3f0e9"
  marble: "#cdcac3"
  ink: "#23302f"
  text-soft: "#43504f"
  line: "#d9d5ca"
typography:
  logo:
    fontFamily: "Marcellus, Georgia, serif"
    fontSize: "clamp(19px, 1.5vw, 26px)"
    lineHeight: 1
  display:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(44px, min(5.15vw, 10.2svh), 108px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.025em"
  display-script:
    fontFamily: "Bodoni Moda, Didot, Georgia, serif"
    fontSize: "0.84em"
    fontWeight: 400
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(32px, 3vw, 60px)"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  headline-serif:
    fontFamily: "Instrument Serif, Times New Roman, serif"
    fontSize: "min(4.1vw, 9.2svh)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(28px, 13.2cqi, 60px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.025em"
  title-script:
    fontFamily: "Bodoni Moda, Didot, Georgia, serif"
    fontSize: "1.55em"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "-0.035em"
  number:
    fontFamily: "Bodoni Moda, Didot, Georgia, serif"
    fontSize: "clamp(30px, 2.6vw, 48px)"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.05em"
  lead:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(14px, 0.96vw, 18px)"
    fontWeight: 400
    lineHeight: 1.4
  body:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(14px, 0.86vw, 18px)"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(13px, 0.95vw, 17px)"
    fontWeight: 400
    lineHeight: 1.25
  button-large:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(13px, 0.9vw, 17px)"
    fontWeight: 500
    lineHeight: 1.25
  button-small:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(13px, 0.9vw, 17px)"
    fontWeight: 500
    lineHeight: 1.25
  stay-button:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.25
  price:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.25
  rating:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.25
  bar-logo:
    fontFamily: "Marcellus, Georgia, serif"
    fontSize: "15px"
    lineHeight: 1
  bar-link:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.25
  photo-count:
    fontFamily: "Inter Tight, Helvetica Neue, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.25
rounded:
  button: "2px"
  strip: "5px"
  scene-photo: "clamp(8px, 0.7vw, 14px)"
  pill: "99px"
spacing:
  gutter: "clamp(20px, 2.7vw, 56px)"
  section: "clamp(72px, 7.9vw, 160px)"
  grid-row: "clamp(40px, 3.4vw, 72px)"
  grid-column: "clamp(28px, 2.9vw, 60px)"
  card-gap: "clamp(18px, 1.7vw, 36px)"
components:
  button-large:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.button-large}"
    rounded: "{rounded.button}"
    padding: "0 28px"
    height: "clamp(48px, 3.6vw, 68px)"
  button-large-hover:
    backgroundColor: "{colors.cream}"
  button-small:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.button-small}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "clamp(40px, 2.7vw, 52px)"
  button-small-hover:
    backgroundColor: "{colors.cream}"
  stay-button-solid:
    backgroundColor: "{colors.deep}"
    textColor: "{colors.paper}"
    typography: "{typography.stay-button}"
    rounded: "{rounded.button}"
    padding: "0 12px"
    height: "48px"
  stay-button-solid-hover:
    backgroundColor: "{colors.deep-hover}"
  stay-button-outline:
    textColor: "{colors.deep}"
    typography: "{typography.stay-button}"
    rounded: "{rounded.button}"
    padding: "0 12px"
    height: "48px"
  stay-button-outline-hover:
    backgroundColor: "{colors.deep}"
    textColor: "{colors.paper}"
  price-tag:
    backgroundColor: "rgb(251 248 241 / 0.92)"
    textColor: "{colors.deep}"
    typography: "{typography.price}"
    rounded: "{rounded.button}"
    padding: "8px 14px"
  photo-count:
    backgroundColor: "rgb(6 25 27 / 0.62)"
    textColor: "{colors.paper}"
    typography: "{typography.photo-count}"
    rounded: "{rounded.button}"
    padding: "6px 11px"
  bar:
    backgroundColor: "{colors.deep}"
    textColor: "{colors.paper}"
    typography: "{typography.bar-link}"
    rounded: "{rounded.button}"
    padding: "0 6px 0 16px"
    height: "52px"
  nav-link:
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    padding: "10px 0"
---

# Design System: Aluguel Temporada

Os títulos e alguns termos em inglês são exigidos pelo Impeccable. Os valores acima vêm de `css/style.css`. Se houver diferença, vale o código, e este arquivo precisa ser atualizado. Antes de entregar uma seção, use também o `QUALIDADE.md`.

## Overview

**Creative North Star: "Do apartamento ao mar"**

O site é uma viagem. Ela começa na sala de frente para o mar, passa pelo mármore e se abre para a cidade no fim de tarde, onde estão os apartamentos. O clima é envolvente e surpreendente. Fotos, vídeo e materiais, como pedra, areia e água, criam as cenas.

Na passagem entre cenas, uma parte leva à outra: o mármore quebra e revela o vídeo da cidade, a miniatura cresce e vira o mapa, e as fotos empilhadas formam os cartões. Nas partes com informações, o visual fica mais calmo, com fundo claro, linhas finas e texto fácil de ler.

A rolagem conduz as cenas grandes, e os atalhos levam direto ao conteúdo para quem tem pressa. Botões e controles respondem rápido (140 a 250 ms) e quase sempre desaceleram no final (`cubic-bezier(0.23, 1, 0.32, 1)`). A abertura dura 5,25 segundos, e qualquer clique, toque, rolagem ou tecla pula para o fim. Com movimento reduzido, a abertura, as cenas presas e a pilha não são ativadas, e o conteúdo continua disponível.

`mapa.html` ainda tem estilo próprio: fontes Cormorant Garamond e Jost, marcadores verdes e botão terracota. **Esse estilo é provisório.** Quando o mapa for ajustado, ele deve seguir as fontes e cores deste guia. Por isso, o estilo atual do mapa não está nos valores acima.

**Key Characteristics:**
- Uma viagem contínua, conduzida pela rolagem.
- Fotos grandes, vídeo da cidade e materiais dos apartamentos.
- Verde-azulado quase preto com tons claros e quentes.
- Títulos que misturam maiúsculas simples com um trecho inclinado e elegante.
- Cenas marcantes e áreas de informação calmas.

## Colors

A base vai do mar escuro aos tons claros da luz, da espuma, da areia e da pedra. As cores mais vivas aparecem nas fotos e nas cenas.

### Primary
- **Mar Profundo** (`deep`): fundo da abertura, do menu do celular e do menu pequeno. É também a cor dos textos em áreas claras e do botão cheio dos cartões. Com transparência, escurece partes da foto inicial e o fundo de alguns controles sobre fotos. O tom `deep-hover` aparece quando o mouse passa no botão cheio dos cartões.

### Secondary
- **Luz da Tarde** (`cream`): letras da logo e da abertura. Também aparece quando o mouse passa nos botões retos.

### Neutral
- **Espuma** (`paper`): textos sobre fotos e fundos escuros, além do fundo dos botões retos. Com 92% de opacidade, vira o fundo da etiqueta de preço.
- **Areia Clara** (`sand`): fundo dos cartões dos apartamentos.
- **Mármore** (`marble`): cor lisa usada até a pedra carregar ou quando o efeito 3D não funciona.
- **Texto dos botões** (`ink`): texto dos botões retos sobre Espuma.
- **Texto suave** (`text-soft`): descrição nos cartões, sobre Areia Clara.
- **Linha** (`line`): linhas entre as informações e fundo das fotos enquanto elas carregam.

### Named Rules

**Regra da Cor da Viagem.** Fora das fotos, das cenas e do mapa provisório, use as cores deste guia. O verde dos marcadores e o terracota do mapa não devem aparecer em novas seções.

**Regra do Texto Sobre Foto.** Textos sobre fotos usam Espuma, e só a área atrás deles é escurecida com Mar Profundo transparente. O mar da foto continua limpo. A logo é a exceção e usa Luz da Tarde.

## Typography

**Logo Font:** Marcellus (alternativas: Georgia, serif)
**Display Font:** Inter Tight com Bodoni Moda inclinada (alternativas: Helvetica Neue e Arial; Didot e Georgia)
**Body Font:** Inter Tight (alternativas: Helvetica Neue e Arial)
**Scene Font:** Instrument Serif (alternativa: Times New Roman)

**Character:** Inter Tight é simples e direta. Bodoni Moda inclinada traz contraste e elegância em poucas palavras e números. As fontes da página ficam no próprio projeto, em `assets/fonts/`.

### Hierarchy
- **Logo** (`logo`): "ALUGUEL" e "TEMPORADA" em duas linhas, com um contorno fino (0,018em) que engrossa as letras.
- **Display** (`display` com `display-script`): título da tela inicial. A parte simples fica em maiúsculas, e o destaque usa Bodoni Moda inclinada, sem maiúsculas. A palavra curta antes do destaque fica pequena (0,21em, mínimo de 13px). Até 760px, o título usa `min(13vw, 64px)` e o destaque, 0,8em.
- **Headline** (`headline`): título forte da galeria, com largura máxima de 19em.
- **Scene headline** (`headline-serif`): "Apartamentos disponíveis" na cena da areia. Em telas em pé (proporção de até 9:10), usa `min(10.6vw, 7svh)`. Sem a animação, usa `clamp(44px, 4.7vw, 92px)`.
- **Title** (`title` com `title-script`): nome de cada apartamento, o maior destaque do cartão. Fica em maiúsculas, e a última palavra vai para outra linha, em Bodoni Moda inclinada, com um contorno fino (0,014em) para deixar números como o 4 fáceis de ler. Nomes com uma só palavra não têm o trecho inclinado. O tamanho acompanha a largura da coluna.
- **Number** (`number`): números da tela inicial, em Bodoni Moda inclinada.
- **Lead** (`lead`): texto de apoio da tela inicial, com largura máxima de 24ch. Até 760px, usa 16px e 30ch.
- **Body** (`body`): descrição dos cartões. As informações usam o mesmo tamanho, com linhas de 1,25. Até 760px, os dois usam 15px. O tamanho base da página é 16px.
- **Menu pequeno e número da foto** (`bar-logo`, `bar-link` e `photo-count`): logo, links em maiúsculas e contagem como "1 / 3". Abaixo de 360px, a logo usa 13px.
- **Label** (`label`): menu em maiúsculas e contato sem maiúsculas. No menu de até 1100px, os links usam 28px.

### Named Rules

**Regra da Mistura.** Os títulos principais das próximas seções seguem o estilo da abertura: Inter Tight em maiúsculas e um trecho curto em Bodoni Moda inclinada. Os títulos atuais da galeria e da areia não mudam. **A definir:** o tamanho desse estilo nos títulos das seções. Os nomes dos apartamentos usam `title`. O tamanho de `display` vale só para o título da abertura.

**Regra do Destaque Curto.** Use Bodoni Moda só em trechos curtos de títulos e em números de destaque. Ela nunca é usada em textos longos, botões ou no menu.

**Regra da Marca.** Marcellus aparece só na logo, inclusive no menu pequeno, e na abertura.

## Layout

As cenas ocupam toda a largura. Em geral, textos e cartões respeitam a margem lateral (`gutter`), que acompanha a largura da tela. Na cena da areia, as posições mudam com o formato da tela.

- **Tela inicial:** ocupa a altura da tela, com mínimo de 600px. O título fica à esquerda e o texto de apoio, à direita. Embaixo ficam os números e o botão. Até 760px, tudo fica em uma coluna, e o botão ocupa toda a largura.
- **Galeria:** há um espaço grande no topo (`section`). O texto fica em uma área de até 1240px, e a faixa de fotos ocupa toda a largura.
- **Cartões:** são duas colunas, com espaços `grid-row` e `grid-column`. Em cada cartão, a foto ocupa 52 partes e as informações, 48, separadas por `card-gap`. Até 1180px, há um cartão por linha, com as informações centralizadas na altura da foto. Até 760px, a foto vai de um lado ao outro da tela, começa no topo da seção e fica acima das informações, com 56px entre os cartões.
- **Cena da areia:** o título e a miniatura do mapa ficam no centro, rodeados pelas fotos. Em telas em pé, com proporção de até 9:10, o título vai para a esquerda e a miniatura ocupa 84% da largura.
- **Menu pequeno:** fica no centro do pé da tela, a pelo menos 12px da borda. `--bar-space` é o espaço que ele ocupa, com essa margem. O mapa termina acima dele.
- **Menu:** até 1100px, ocupa a tela inteira. Os espaços também consideram as áreas seguras do celular.

## Elevation & Depth

Nas cenas, a profundidade vem dos desenhos em 3D, da luz sobre a pedra e de objetos que parecem apoiados na areia. Nos cartões atuais, as cores, as linhas e os espaços separam as informações, sem sombra.

### Shadow Vocabulary
- **Sobre a areia** (`box-shadow: 0 2px 4px rgb(0 0 0 / 0.16), 0 16px 34px rgb(0 0 0 / 0.22)`): fotos soltas e miniatura do mapa, como se estivessem apoiadas na areia.

### Named Rules

**Regra da Sombra Leve.** Novos cartões podem ter uma sombra leve. Os atuais continuam sem sombra. **A definir:** o valor dessa sombra, no primeiro cartão novo. Ela deve ser mais suave que a sombra Sobre a areia, que fica só nas cenas.

## Shapes

Botões retos e cantos suaves nas fotos criam contraste. O tamanho dos cantos depende do uso:

- **Botões retos:** cantos quase retos (`button`).
- **Fotos curvas:** cantos pequenos (`strip`). As fotos têm a mesma largura, e a altura aumenta do centro para as bordas, como em uma parede curva.
- **Fotos na areia:** cantos suaves (`scene-photo`) e inclinação de 3 a 7 graus, para qualquer lado. A área reservada à miniatura do mapa tem cantos de 14px.
- **Fotos dos cartões:** cantos quase retos (`button`) e proporção mínima de 4:5. Se as informações forem mais altas, a foto acompanha, com recorte e sem esticar. Até 760px, é quadrada e não tem cantos arredondados.
- **Etiquetas e botões dos cartões:** cantos quase retos (`button`). As setas continuam redondas.
- **Nome nas fotos curvas:** formato arredondado (`pill`).

Os ícones da lista e das setas dos cartões têm 20px, traço de 1,6 e pontas arredondadas. As estrelas e os ícones de contato são preenchidos.

## Components

### Buttons

Retos, elegantes e diretos.

- **Shape:** cantos quase retos (`button`).
- **Primary:** fundo Espuma, texto `ink` em maiúsculas e peso 500. Há um tamanho grande e um pequeno. O pequeno some até 760px. Nesse caso, o grande ocupa toda a largura, com 54px de altura e texto de 14px.
- **Hover / Focus:** com o mouse, o fundo muda para Luz da Tarde em 200 ms. Ao clicar ou tocar, o botão diminui para 97% em 140 ms. Com movimento reduzido, ele não diminui. O foco do teclado tem contorno Espuma de 2px, afastado 4px. Em áreas claras, esse contorno precisa ser escuro.
- **Nos cartões:** um botão cheio e um com contorno de 1,5px dividem a largura e têm 48px de altura. Com o mouse, o cheio usa `deep-hover`, e o de contorno fica com fundo Mar Profundo e texto Espuma.

**Regra do Botão Reto.** Os botões principais são retos e em maiúsculas. Sobre fotos, usam fundo Espuma. Em áreas claras, usam Mar Profundo com texto Espuma ou só o contorno, como nos cartões.

### Chips

Etiquetas pequenas. São retas nos cartões e arredondadas nas fotos curvas. Elas mostram informações e não são botões.

- **Style:** a nota aparece sem fundo, com cinco estrelas preenchidas, para não disputar atenção com o nome. O preço fica sobre a foto, a 16px do topo e da esquerda, com fundo Espuma quase opaco.
- **Nome da foto:** nas fotos curvas, uma etiqueta com Mar Profundo transparente segue o mouse e aparece em 180 ms.

### Cards / Containers

Cartões abertos, com foto e informações lado a lado.

- **Corner Style:** a foto tem cantos quase retos (`button`).
- **Background:** usa a Areia Clara da seção, sem uma caixa em volta.
- **Shadow Strategy:** os cartões atuais não têm sombra. Para os novos, siga a Regra da Sombra Leve.
- **Border:** linhas `line` de 1px entre as informações.
- **Photos:** deslizam para os lados e param uma por vez. O número da foto, como "1 / 3", fica embaixo, à direita. As setas têm círculos de 34px, mas a área de toque tem 44px. Com uma foto só, as setas e o número não aparecem.
- **Content:** nota, nome, descrição, quatro informações com ícones e dois botões.

### Navigation

Discreta sobre a foto e em tela cheia em telas de até 1100px.

- **Computador:** os links usam maiúsculas e a cor Espuma. Com o mouse, uma linha de 1px cresce da esquerda em 250 ms.
- **Até 1100px:** um botão de duas linhas, com área de 44px, abre o menu sobre Mar Profundo em 220 ms e vira um X. O contato some até 760px.

### Menu pequeno

Uma placa reta e discreta, sempre sem sombra, com a logo e os atalhos **Apartamentos** e **Mapa**.

- **Quando aparece:** depois da tela inicial, em 220 ms, e fica visível durante a viagem. Com a pilha, quando as informações dos cartões começam a aparecer, some ao descer, em 160 ms, para não cobrir os botões. Volta ao subir e no fim da página.
- **Movimento:** sobe 12px ao aparecer e desce 12px ao sumir. Se a pessoa muda de direção, ele continua de onde está. Com movimento reduzido, só aparece e desaparece aos poucos.
- **Onde estou:** uma linha de 1px marca a parte atual.
- **Toque e teclado:** os links têm 44px de altura. Se o menu estiver escondido nos cartões, ele aparece ao receber o foco do teclado.
- **Explorar o mapa:** este botão reto só aparece para quem usa o teclado, depois da galeria.

**Regra do Atalho Pronto.** Um atalho leva ao conteúdo já aberto, nunca ao começo de uma animação. O conteúdo já precisa estar aberto na primeira imagem. A viagem completa continua para quem rola a página.

### Mapa

O estilo é provisório, mas estas regras de uso ficam:

- **Enquadramento:** mostra todos os apartamentos da cidade, o mais perto possível, sem deixá-los embaixo dos botões.
- **Marcadores:** têm pelo menos 44px. Os que estão muito perto se afastam até 48px entre os centros. Ao aproximar o mapa, cada um volta ao local exato.
- **Celular:** a troca de cidade fica no topo, longe dos marcadores.
- **Dica:** primeiro explica como ver os apartamentos e depois mostra os movimentos. Some sozinha, e dá para fechá-la em **Entendi** ou com Esc.
- **Teclado:** só os marcadores visíveis recebem foco. Os outros ficam na lista. A ficha e a lista recebem o foco ao abrir e o devolvem ao fechar.

### Mar vivo e brisa

Na tela inicial, o mar e as cortinas se movem, e o resto da sala fica parado. Quando a abertura termina, a luz surge no horizonte e vem até a sala em 2,4 segundos. A brisa vem logo atrás dela. Entra pela janela aberta, move primeiro a cortina do meio e depois as outras, com menos força.

- **Mar:** o efeito só desenha luz e sombra por cima da foto, dentro de um recorte da água. O recorte acompanha as cortinas, para os brilhos não passarem por cima do tecido.
- **Cortinas:** o tecido fica preso no trilho e se move mais embaixo. Passa por trás do sofá, da mesa e das cadeiras, que são contornados na foto ampliada. O brilho claro nas bordas deles não se move com o tecido. Dos lados, o movimento diminui até parar, para não deformar pilares, janelas e luminária.
- **Entrada:** cada cortina espera a brisa chegar. A troca da foto pelo tecido termina antes de o movimento ficar visível e mantém quase a mesma nitidez.
- **Alinhamento:** o desenho usa os mesmos pixels inteiros da tela que a foto. A simulação de celular do Chrome arredonda de outro jeito. Para testar isso, usar `--force-device-scale-factor` ou um celular de verdade.
- **Quando para:** fora da tela. Ao voltar, tudo continua de onde parou. Com movimento reduzido ou sem WebGL 2, aparece só a foto.
- **Aparelhos lentos:** primeiro, diminui a nitidez do desenho, sem passar de um ponto por pixel. Depois, diminui a quantidade de quadros.
- **Trocar a foto:** atualizar as medidas em `tools/mascara_mar.py` e `tools/mapa_cortinas.py` e gerar os dois arquivos de novo. Sem isso, o efeito aparece no lugar errado.

### Fotos curvas

As fotos se movem sozinhas para a esquerda, como em uma parede curva. A pessoa também pode arrastá-las ou usar as setas do teclado. Sem JavaScript, elas formam uma faixa simples que rola para os lados. O sentido do movimento ainda pode mudar.

### Mármore

A pedra é lisa e clara. Quando o mouse ou o dedo passa, desenhos em relevo, como folhas e conchas, aparecem e depois afundam. Antes da quebra, a frase "Escolhemos cada apartamento. *Cuidamos* de cada estadia." aparece gravada na pedra: quando ela chega na tela, as palavras surgem sozinhas, uma a uma, em pouco mais de um segundo, e nunca ficam pela metade. As letras são pintadas em `deep`, com bordas nítidas e só um fio de luz na borda voltada para a luz, seguindo a Regra da Mistura (Inter Tight em maiúsculas e Bodoni Moda inclinada), e ficam centralizadas. Na passagem para o vídeo da cidade, a quebra tem dois tempos: primeiro a pedra racha em placas grandes e uma luz de fim de tarde passa pelas rachaduras; depois as placas caem quase juntas, sólidas e com a cor do mármore, e somem ao longe, revelando a cidade. Sem WebGL 2 ou com movimento reduzido, ela fica lisa e na cor `marble`, com a frase parada em `deep`.

### Da cidade ao mapa

Atrás do mármore, aparece um vídeo da cidade no fim de tarde, que se aproxima devagar com a rolagem. Ele escurece com o verde `deep` quando o título, em `paper`, e as capas dos apartamentos sobem em volta da miniatura do mapa. O vídeo fica fixo na tela até os cartões: no computador, a pilha de fotos passa por cima dele e o fundo `sand` volta quando os cartões se abrem. No celular e no tablet, os cartões sobem por cima do vídeo como uma página. Com economia de dados ou se o vídeo não tocar, fica a foto parada dele. Depois, as fotos saem pelos lados e a miniatura cresce até abrir o mapa. Por fim, as fotos empilhadas se espalham e formam os cartões. Nesse momento, a página fica presa por 0,8 tela. Com um cartão por linha (até 1180px) ou em telas com menos de 600px de altura, não há pilha, e os cartões já aparecem prontos. O resto das informações aparece quando as fotos estão terminando de chegar ao lugar.

## Do's and Don'ts

### Do:
- **Do** planejar como cada nova seção entra e sai, para que ela pareça parte da viagem do apartamento ao mar.
- **Do** usar a mistura de Inter Tight em maiúsculas e Bodoni Moda inclinada nos títulos principais das próximas seções.
- **Do** usar botões retos (2px) e em maiúsculas nas próximas seções.
- **Do** manter calmas as áreas com informações, com fundo claro e espaço para ler.
- **Do** deixar o foco do teclado fácil de ver: contorno Espuma em áreas escuras e Mar Profundo em áreas claras.
- **Do** fazer cada atalho levar ao conteúdo já pronto para usar.
- **Do** usar áreas de toque de pelo menos 44px, sem colocar umas sobre as outras.
- **Do** conferir todos os itens do `QUALIDADE.md` que se aplicam antes de entregar uma seção.
- **Do** oferecer uma versão com movimento reduzido e uma alternativa para cada nova cena em 3D.
- **Do** manter as proporções das fotos comuns com recorte (`object-fit: cover`). Só as fotos curvas mudam de formato de propósito.

### Don't:
- **Don't** usar Cormorant Garamond, Jost, o verde dos marcadores ou o terracota do mapa em novas seções.
- **Don't** usar botões principais arredondados.
- **Don't** dar fundo, sombra ou tamanho extra a outros textos do cartão. O destaque é o nome.
- **Don't** usar a sombra Sobre a areia em cartões com informações.
- **Don't** colocar um texto pequeno acima dos títulos das novas seções.
- **Don't** prender a tela perto de informações importantes por mais de 0,8 tela no computador. No celular e no tablet com um cartão por linha, não prender.
- **Don't** cobrir a ação principal com botões ou menus fixos.
- **Don't** mover outras partes da foto da tela inicial. Só o mar e as cortinas se movem.
- **Don't** usar Bodoni Moda em textos longos, botões ou no menu.
- **Don't** usar Marcellus fora da logo e da abertura.
- **Don't** mudar as partes atuais só para seguir as regras das próximas seções.
