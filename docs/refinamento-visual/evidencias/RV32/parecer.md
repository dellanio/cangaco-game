# Piancó · Revisão visual independente

Autoria da cena — Equipe Piancó
Revisor — olhar32c

## Três pontos de maior impacto

1. **P1 · A frente de combate perde definição.** Em `grande-1920.png`, à esquerda, as pontas de lança se misturam aos chapéus e às montarias. Em `longe-1920.png`, os emblemas têm quase o tamanho dos soldados. A cor identifica o bando, mas é difícil acompanhar um combatente na transição entre fileiras. Comparar uma versão com menor sobreposição visual dos símbolos, preservando as posições de jogo.
2. **P2 · Algumas bases parecem contornadas a carvão.** Em `detalhe-1920.png`, o escuro em volta dos postes do guincho à esquerda e dos objetos junto ao forno tem mais peso que o relevo da rua. Reduzir a extensão lateral dessas manchas sem perder o contato. Manter o sol ao sul e a projeção ao norte, visível atrás das montarias na sequência.
3. **P2 · Os tufos distantes se repetem.** No chão aberto à direita do combate em `longe-1920.png`, pequenas plantas verdes formam salpicos de tamanho parecido. Agrupar parte delas junto às curvas do terreno e preservar áreas abertas em torno das tropas.

Nenhuma falha P0 observada.

## Nota artística de 8,0/10

A vila conserva a organização da referência mesmo com o conjunto de casas mais compacto. O encontro da margem azul com os telhados e a mudança de textura entre o terreiro e a roça são os pontos mais fortes. A distinção entre materiais sobrevive ao zoom. A leitura das unidades individuais cai mais depressa do que a das construções. Essa diferença pesa na nota artística.

**Campanha em 1366 × 768.** Em `fases/fase-01-pianco-1366.png`, o cartão do Cabo Branco mostra a meta, o contador de prédios e os botões Acampamento e Reler. A rua, os trabalhadores e a tropa à direita ficam à vista com Construir aberto. Os cadeados distinguem os prédios indisponíveis. A névoa encobre a região externa, portanto este quadro inicial não comprova a localização do alvo. A vista livre não exige esse cartão. As capturas sem seleção não permitem julgar as barras de vida.

## Evidência e limites

O relatório `07-visual-gate.md` registra os dez critérios, os sete pares e as cinco exclusões. A média de **2,30/3** atinge o mínimo, sem zeros. A nota artística é uma avaliação separada.

A identificação de Three.js 0.180.0 e do alvo único WebGL2 vem de `../../arquitetura.json`. Os metadados das imagens confirmam WebGL 2.0 em Chromium com ANGLE e SwiftShader, sem troca de API observada. As vistas de jogo a 1920 × 1080 e a campanha usam o perfil leve. Os pares usam o alto, na mesma vista da vila, inclinação de 42°, semente 20260920 e passo 29010. A captura local usa a porta 6089 e a de campanha, 6078. O escopo é visual e não inclui validação do código ou desempenho em GPU física.

Os passos 0 a 5 cobrem os instantes de simulação 57 a 62 em câmera fixa. Mostram poses e efeitos sucessivos, sem medir fluidez em tempo real. Os pares comprovam a alteração local vista em cada quadro. Não testam transições durante panorâmica, órbita no açude, incidência de luz em movimento ou recuperação de contexto. A referência e a vila mostram seca à luz do dia, com relógios de partida distintos.
