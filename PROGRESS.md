# Progresso: Aluguel Temporada

Atualizado em 30/11/2026.

- **Site no ar:** https://guto1x.github.io/alugue-temporada/
- **Repositório:** https://github.com/Guto1x/alugue-temporada (público, branch `main`)

## Pronto

Na ordem em que aparece na página:

1. **Abertura:** as letras se separam, a foto da sala abre e as palavras viram a logo.
2. **Tela inicial:** foto da sala, menu, números e botões.
3. **Fotos curvas:** faixa que anda sozinha e pode ser arrastada, sobre mármore que reage ao mouse e ao toque.
4. **Mármore quebrando:** a frase "Escolhemos cada apartamento. *Cuidamos* de cada estadia." aparece gravada na pedra, palavra por palavra. Depois a pedra racha em placas grandes, com luz dourada passando pelas letras, e as placas caem juntas levando pedaços da frase e revelando o vídeo da cidade.
5. **Vídeo da cidade:** atrás do mármore, um vídeo de Balneário Camboriú no fim de tarde (Pexels), que repete sem emenda. Fica atrás das fotos, do mapa e da pilha dos cartões.
6. **Fotos e miniatura do mapa:** a capa de cada um dos 8 apartamentos, em volta do mapa em tamanho menor.
7. **Mapa aberto:** a miniatura cresce até abrir o mapa, com 7 apartamentos em Itapema e 1 em Balneário Camboriú. Uma dica animada mostra como usar.
8. **Cartões dos apartamentos:** as fotos empilhadas se espalham e formam os 8 cartões.

Também prontos: versões para celular e tablet, opção com movimento reduzido, alternativas quando os gráficos 3D não funcionam e publicação automática.

## Falta fazer

### Dados reais
- [ ] Nome, preço, nota, descrição e informações de cada cartão (`js/apartamentos.js`)
- [ ] Fotos separadas por apartamento. São 11 fotos, e algumas se repetem. O ideal é 960 x 1080 px, com a capa primeiro
- [ ] Fotos maiores da cobertura e da sala de estar
- [ ] Links dos botões **Reservar** e **Saiba mais** (`js/apartamentos.js`)
- [ ] Textos, fotos e links dos apartamentos no mapa (`mapa.html`)
- [ ] Usar os mesmos nomes no mapa e nos cartões
- [ ] Telefone, localização e números da tela inicial (`index.html`)

### Seções e links
- [ ] Destinos dos botões **Reservar** e **Consultar datas** da tela inicial
- [ ] Seções do menu que ainda não existem: Como funciona, Proprietários, Sobre nós e Dúvidas

### Avaliações dos hóspedes (planejado, ainda não feito)
Ideia: mostrar as avaliações do Airbnb logo depois dos cartões. É o momento em que a pessoa já viu os apartamentos e pensa: "posso confiar?".

- **Como fica:** uma avaliação por vez, em letras grandes e elegantes (a mesma fonte do título "Apartamentos disponíveis"), como as citações de revista dos sites premiados. Embaixo, o primeiro nome do hóspede, a cidade, o mês e o apartamento. As outras avaliações passam com a rolagem ou com setas. Nada de grade de caixinhas iguais.
- **No topo da seção:** a nota geral e o total de avaliações no Airbnb, com o link "Ver todas no Airbnb". O link é o que prova que as avaliações são reais.
- **Nos cartões:** a nota de cada apartamento vem do Airbnb, com o número de avaliações ao lado.
- **Na tela inicial:** o número "87+ avaliações verificadas" passa a ser o total real.
- **Regras:** copiar o texto sem mudar o sentido (pode cortar trechos com "…"), mostrar só o primeiro nome e sempre a data. Não usar a logo do Airbnb, só o nome dele no texto e o link.
- **Onde vai ficar:** `js/avaliacoes.js`, no mesmo formato de `js/apartamentos.js`.

O que preciso de vocês:
- [ ] De 10 a 15 avaliações favoritas, com texto, primeiro nome, cidade, mês e ano, e o apartamento
- [ ] Nota geral e total de avaliações de cada anúncio
- [ ] Link de cada anúncio no Airbnb
- [ ] Se vocês são Superhost (Superanfitrião)

### Decisões
- [ ] Mostrar a localização exata dos apartamentos ou só a região
- [ ] Manter o repositório público ou deixá-lo privado (conferir antes se o plano do GitHub permite usar o Pages)
- [ ] Sentido das fotos curvas: hoje elas andam para a esquerda

### Testes e segurança
- [ ] Testar em celulares de verdade, incluindo os gestos com dois dedos no mapa
- [ ] Testar em um computador mais simples
- [ ] Limitar a chave do Mapbox a `https://guto1x.github.io`, se a conta permitir, e acompanhar o uso

## Publicação

- O `.github/workflows/publicar.yml` publica o site a **cada envio para a `main`**. Também dá para usar **Actions > Publicar site > Run workflow**.
- Em **Settings > Pages**, a origem precisa continuar como **GitHub Actions**.
- A chave do mapa fica no secret `MAPBOX_TOKEN`, no GitHub, e em `js/mapbox-token.js`, no computador. **Não colocar a chave no código.** Ela fica visível no navegador de quem visita o site.
- Só vão para o site: `index.html`, `mapa.html`, `assets/`, `css/` e `js/`.

## Onde mexer

| O quê | Arquivo |
| --- | --- |
| Textos e estrutura da página | `index.html` |
| Dados e fotos dos cartões | `js/apartamentos.js` |
| Mapa, apartamentos no mapa e dica | `mapa.html` |
| Cores, fontes e tamanhos | `css/style.css` |
| Abertura e menu do celular | `js/intro.js` e `js/menu.js` |
| Fotos curvas | `js/gallery.js` |
| Mármore e quebra | `js/marble.js` e `js/shards.js` |
| Frase gravada no mármore | texto em `index.html` (`.passage-words`); o `js/marble.js` copia as letras para a pedra |
| Relevo do mármore | `js/marble-relief.js`, gerado por `tools/relevo_marmore.py` |
| Vídeo da cidade | `assets/video/` (origem em `origem.txt`), controlado pelo `js/reveal.js` |
| Momentos das fotos e do mapa | `js/reveal.js` |
| Fotos empilhadas e cartões | `js/stays.js` |

## Só no computador

Estes itens não vão para o GitHub. Guarde uma cópia deles:

- `referencias/`: vídeos de referência e fotos originais, incluindo a única cópia encontrada da foto original da sala (`sala-original.png`).
- `js/mapbox-token.js`: chave usada para ver o mapa no computador.
