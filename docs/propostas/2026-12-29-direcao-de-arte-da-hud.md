# Direção de arte da HUD de gibão, segunda rodada

Feita com as skills `art-direction`, `realistic-hud` e `visual-gate` do repositório `fantastic-game-starter`, a pedido do operador.
Referência: `assets/base/hud-gibao/operador/`. Lado a lado: `evidencias/hud-gibao/juiz-1/f11.jpg` (à esquerda a referência).

## O que o avaliador independente disse da primeira rodada
Recebeu as imagens e a rubrica, sem as notas de quem fez. **Reprovada: 1,2 de 3 na tela inteira (a skill pede 2,3) e 1,2 na interface.** Ressalva: as capturas da
primeira rodada foram tiradas com metade dos pontos no mundo, por falta de placa; parte do "mundo borrado" é da foto. A segunda rodada usa todos os pontos.

A régua objetiva da `realistic-hud` também reprovou: letras de 11 a 13 px (pede 14), ilhas a 6 a 10 px da borda (pede 16), legenda da estação por cima dos botões do tempo em 1366, 56% da
tela coberta em 1366 com as estatísticas.

## A referência, lida antes da técnica
1. **Couro:** chocolate avermelhado, quase liso, mais claro em cima e escuro na beira. O nosso saiu arroxeado, com ondulação repetida.
2. **Costura:** um pesponto fino, cor de bronze velho, só na moldura de fora. Botão pequeno, carta e aba não têm costura.
3. **Latão:** bronze velho, marrom, com sujeira no fundo; brilho só na quina.
4. **Botão escuro:** o mesmo couro da mesa, com beira em bisel e miolo rebaixado.
5. **Assinatura:** a mesa de couro com cartas de papel; o aro redondo do mapa; a barra de recursos com asas; a peça escolhida acesa em terracota.

## Tabela
| Elemento | Técnica | Custo | Veredito |
| --- | --- | --- | --- |
| Couro quente, com beira escura (assinatura) | material do Blender: cor nova, menos espelho, oclusão no fundo do relevo | nenhum arquivo a mais | manter, refazer |
| Pesponto só na moldura de fora | `costura` fina e escura; sai de botão, carta e aba | menos bytes | manter, refazer |
| Bronze velho | cor mais marrom, oclusão como sujeira | nenhum | manter, refazer |
| Oito ícones de recurso em 3D | modelos novos no kit, 44 px | 8 imagens, cerca de 30 KB | incluir |
| Ícones de aba e ferramenta em creme | filtro de cor na folha | nenhum | manter, refazer |
| Papel rasgado e filigrana em botão pequeno | existe, mas vira ruído abaixo de 40 px | - | cortar |
| "Rosa · 0:44" no medalhão | o relógio das estações diz mais | - | cortar |
| Estradas desenhadas no minimapa | o minimapa é o mapa de verdade; estrada inventada mentiria | - | cortar |
| Botão Sair | página de navegador não se fecha sozinha | - | cortar |

## Números que valem para toda peça
- Couro `#4a2616` na foto pronta, mais ou menos 12 de cada canal; couro nunca com azul maior que verde.
- Letra: 14 px no mínimo, em toda janela. Duas famílias: PT Serif para nome, título e botão de ação; PT Sans para número e rótulo.
- Couro é ação (mesa, botão, aba). Papel é leitura (objetivo, aviso, fala, opções, estatísticas).
- Terracota acesa: um significado só, "é este que vale agora". Uma por grupo.
- 16 px da borda da janela até qualquer ilha; a barra de recursos encosta em cima, como na referência, e o texto dela respeita os 16.

## Capturas do julgamento
Vila (construir), quartel, tropa, objetivo, opções e menu em 1920 × 1080; armazém e Guerra em 1366 × 768; seis quadros de movimento.

Status: draft (a aprovação é do operador)
