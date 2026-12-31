# Piancó · comparação visual independente

## Três diferenças prioritárias

1. **P1 · Volume da vila.** Em `ref.png` os telhados dominam fachadas baixas e as sombras ficam quase sob as casas. Na referência, a sombra da casa de duas águas avança pela rua à direita e o forno tem uma sombra própria. Manter o sol de comparação e conferir a altura das paredes, a projeção da câmera e a extensão da sombra no chão antes de escurecer a cena.
2. **P1 · Rua encoberta.** Em `vila-1920.jpg` e `panorama-1920.jpg` a vila inteira cabe acima da mesa, mas a escala dificulta ler ofícios junto às portas. Em `fixa-1920.jpg` a escala das telhas se aproxima da referência, porém a aba Vila corta a casa com roda e a mesa cobre o trecho da rua que passa por baixo dela. Ao abrir a mesa, reservar sua altura no cálculo da área útil e manter a rua da construção selecionada à vista.
3. **P2 · Margem do açude.** Na captura a água se estreita em uma faixa com riscos claros e a folhagem parece deitada. Distribuir tufos de alturas diferentes na linha d’água e interromper a borda com reflexos locais. Na referência, juncos e sombras curtas indicam a transição entre água e terra.

Nenhum P0 visual identificado na amostra. P1 indica perda grave diante da direção de arte. P2 indica refinamento.

## Comparação com o mesmo quadro

A coluna de ganho avalia a versão completa de `controles/ref.png` diante de cada alternativa. Os nomes abaixo são relativos a `controles/`. Coordenadas em pixels da imagem original, a partir do alto à esquerda. A porcentagem mede a área do quadro inteiro em que algum canal RGB mudou mais de 5 níveis em 255. Ela ajuda a localizar efeitos discretos e não determina a nota.

| Alternativa | Área | Ganho visual da versão completa | Região e evidência |
|---|---:|---|---|
| ab0.png · repetição | 0,00% | Nenhum esperado | A maior diferença entre canais correspondentes é de um nível. A comparação é estável. |
| ab1.png · sem poeira | 43,68% | Pequeno, com ressalva | Junto ao milho em (1480,400), o ocre mais escuro distingue a terra trabalhada da clareira. A camada é ampla e reduz parte do contraste fino das rachaduras. Não há evidência de poeira em movimento neste par. |
| ab2.png · sem normais | 3,70% | Claro | Em (1600,560), a borda da elevação ganha uma face escura contínua e deixa de parecer uma mancha plana. P2 para suavizar o trecho central, que parece uma linha de tinta. |
| ab3.png · rugosidade fixa | 1,14% | Discreto | Em (640,600), as faixas claras sobre o telhado da oficina se separam melhor das faixas foscas. Na vista inteira a diferença é pequena e não resolve a falta de relevo das telhas. |
| ab4.png · sem oclusão do material | 4,53% | Sim | Em (960,400), a junção dos telhados e o rebaixo da porta ficam mais escuros que os panos expostos. A quina interna ganha espessura. |
| ab5.png · retirada de um componente da sombra | 1,65% | Sim | Em (920,680), o aro e os raios da roda se destacam da parede sob o anexo. A retirada deixa a parede e a roda quase no mesmo tom. |
| ab6.png · retirada do outro componente | 0,53% | Local | Em (640,480), aparece uma projeção estreita no chão junto à estrutura de madeira. Pouca alteração na parede e na roda. |
| ab7.png · sem sombra direcional e prolongamento | 2,10% | Sim | Sem os dois efeitos perdem-se recortes sob beirais e junto à roda. Ainda há manchas de contato na base das casas. O ganho conjunto é maior na fachada que na rua. |
| ab9.png · sem céu rasante | 0,16% | Pequeno | Em (1080,320), traços claros dão textura à água entre o telhado e a margem. A linha de água ainda parece homogênea nas extremidades. |
| aces.png · ACES | 74,37% | Claro | Em (880,80), AgX mantém palha bege, barro vermelho e terra ocre separados. Na alternativa o chão puxa para o amarelo intenso e as bandeiras ficam vermelhas demais diante da referência. |

## Geometria e movimento

Em `perfis.png` a linha inferior acrescenta traves no primeiro conjunto, recorta a cobertura junto à rede e prende o anexo do quarto ao volume principal. A rede, as lanças e os suportes laterais identificam funções em preto. Os corpos centrais do primeiro e do terceiro continuam quase quadrados. A distinção depende dos acessórios.

Na sequência de 21 imagens de `passo0-1920.jpg` a `passo20-1920.jpg`, a cada 100 ms, o cavalo claro no alto do recorte x=760–1080 e y=345–530 gira e avança enquanto as lâminas mudam de ângulo e diferentes unidades reagem a impactos. Barras e faíscas sinalizam dano. **P2** para reduzir a sobreposição de barras e chapéus quando as linhas se juntam. Os quadros mostram fases de ação, sem permitir medir fluidez em tempo real ou confirmar o contato de cada pé. Essa luta e as vistas `grande-1920.jpg` e `longe-1920.jpg` são de inverno. A comparação de paleta usa a vila na seca, com sol ao sul a 57,5°. O contador indica tempo restante da estação.

## Leitura nas situações de jogo

- Em `choque-1920.jpg` e `grande-1920.jpg`, vermelho e azul separam os lados mesmo sem ler as barras. Em `longe-1920.jpg` ainda se identifica a frente, mas é difícil separar as armas individuais.
- Em `fase-04-boqueirao-1920.jpg`, o objetivo das seis investidas fica no canto superior esquerdo. A névoa de guerra separa o açude e as casas da área onde estão os soldados. A captura não permite estabelecer se há caminho transitável na parte oculta.
- A nota 1 de legibilidade se aplica à obstrução do caminho com a mesa aberta em `fixa-1920.jpg`. Na abertura normal o caminho está livre. O problema depende do enquadramento.

A versão de referência para os controles é idêntica a `ref.png`. A comparação com a arte usa `fixa-1920.jpg` ao lado de `referencia.jpg`. A segunda é mais larga em pixels, por isso as duas foram exibidas na mesma largura. O zoom de jogo informado para a captura fixa é 44.
