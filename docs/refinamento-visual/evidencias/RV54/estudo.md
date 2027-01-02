# RV54 — Luz e distância no sertão

A referência desta rodada foi a [prancha de fachadas da RV52](../RV52/fachadas.webp) e a partida da RV53. Mantivemos telha, reboco, couro, capim e terra vermelha. O ZIP original de referências não estava disponível nesta sessão.

## O que mudou

- A luz perde intensidade com a distância à câmera. A composição compartilhada evita aplicar de novo a névoa no solo e nas peças. O solo molhado ganha sulcos e a trilha recebe mais contraste à distância.
- A textura de visibilidade passa de RG para RGBA. O canal azul guarda a distância aproximada à fronteira, calculada em duas passagens. O alfa guarda a máscara de conhecimento por célula. A gravura no papel usa ruído e distância à fronteira, sem copiar o relevo desconhecido.
- Duas variações de anatomia por nível de detalhe da milícia alteram o contorno e as normais em relação à forma de origem. A passagem de sombra acompanha o corpo. Mantivemos o esqueleto e os 29 modelos de origem. Os atributos custam 20 bytes adicionais por vértice da malha afetada. Ainda falta medir o custo em GPU física.
- A mesa da tropa considera a projeção do primeiro destino ativo. As barras de vida da seleção ganham folga acima dos chapéus. O destino da marcha e a posição de simulação dos soldados permanecem intactos.

## Comparação em partida

[04](04.webp) · [05](05.webp) · [07](07.webp) · [Guarda em três instantes](vigia.webp) · [Seleção e marcha](marcha.webp)

Oito soldados selecionados em 05, ordem em (650, 515) e seis passos de aproximação. RV53 acima e RV54 abaixo.

![Destino da tropa e painel](painel.webp)

## Pareceres independentes

| Rodada | Visual | Arte | Leitura e decisão |
| --- | --- | --- | --- |
| A | 18/30 | 6/10 | Fachadas sem contraste. Removemos a atenuação duplicada. |
| B | 19/30 | 7/10 | O destino reapareceu, mas as barras cobriam chapéus. Ajustamos a altura e o solo molhado. |
| C | 18/30 | 6,5/10 | Sobreposição em repouso e pouco contraste em 07. Estreitamos os perfis, clareamos a trilha e desenhamos faixas de tinta na névoa. |
| D | 17/30 | 7/10 | A gravura aquece as margens. A diferença entre planos dentro da vila, a variedade de soldados e a localização de Vicente continuam insuficientes. |

Na rodada D, profundidade, pessoas e legibilidade receberam 1/3. Composição, silhueta, materiais, luz, solo, cor e movimento receberam 2/3. Os pareceres foram feitos por agentes distintos. Cada versão recebeu um parecer, portanto a diferença entre notas também pode refletir diferenças entre avaliadores. Nenhuma alcançou 27/30 e 8,5. A versão D fica na branch como estudo, sem aprovação visual.

## Verificação

Build de produção do sertão e 422 testes da verificação rápida. Chromium com WebGL2 via SwiftShader, sem fonte externa Alfa Slab One. Em 1366 × 768, a borda esquerda do painel passou de x=457 para x=496 com o destino em (459,95 / 589,63). A sequência documenta a marcha, não uma campanha completa.

Próximo experimento proposto: comparar silhuetas esculpidas separadamente na escala real da partida, destacar Vicente no terreno e separar os planos por luz localizada dentro da área conhecida. Avaliar com a mesma câmera antes de mexer de novo na névoa.
