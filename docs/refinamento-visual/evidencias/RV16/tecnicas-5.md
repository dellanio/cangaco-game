# Piancó — revisão independente da quinta versão

## Resultado das sete técnicas

Comparei cada variante a controles/ref.png. O controle ab0 e o ref.png da pasta principal coincidem com ele em RGB. As coordenadas dos recortes indicam x, y, largura e altura em pixels, a partir do canto superior esquerdo. Δ é a diferença absoluta média dos canais RGB, de 0 a 255, em toda a tela de 1920 × 1080, incluindo a interface. O juízo considera a imagem com e sem a técnica nesta versão. Um Δ grande não implica mérito maior.

| Técnica e variante | Δ | Melhorou a imagem? | Evidência no recorte |
| --- | ---: | --- | --- |
| Poeira procedural, ab1 | 3,342 | Sim | 1460, 455, 315 × 160. As manchas junto às fissuras se misturam melhor ao chão por trás das moitas. Sem a camada, a terra é mais pálida e uniforme. |
| Normais, ab2 | 1,248 | Sim | 95, 225, 315 × 160. O barranco sob as pedras tem borda escura e desnível legível, quase ausentes na variante. |
| Rugosidade variável, ab3 | 0,491 | Sim, localmente | 320, 680, 315 × 160. Os reflexos estreitos no telhado de barro à esquerda ajudam a distinguir a cerâmica da palha. A rugosidade fixa apaga parte das faixas. Pouco efeito aparente no couro em escala de jogo. |
| Oclusão do material, ab4 | 1,224 | Sim | 1010, 0, 315 × 160. O interior do pátio fica mais escuro sob o telhado e as peças de madeira se separam da parede. Alguns vãos internos perdem detalhe. |
| Sombra direcional e prolongamento de contato, ab7 | 0,712 | Sim, com ressalva | 960, 325, 360 × 220. O volume junto à oficina com interrogação escurece muito. Ao retirar só a sombra em ab5 (Δ 0,553), reaparece a textura sob a mancha. Sem o prolongamento em ab6 (Δ 0,150), a mudança é bem menor. O beiral do telhado baixo ganha profundidade, mas a mancha junto à oficina chega a parecer preta. |
| Céu rasante, ab9 | 0,065 | Sim, no açude | 870, 220, 315 × 160. Os reflexos curtos dão luminosidade ao centro azul e ajudam a ler água. Só 0,48% da tela varia em pelo menos três níveis médios por pixel. |
| AgX frente a ACES, aces | 13,427 | Sim | 700, 390, 315 × 160. AgX mantém a terracota próxima da referência. ACES torna a cobertura dupla vermelho vivo e a rua amarela, prejudicando a separação da bandeira. |

A sombra contratada deve apontar para o norte, com sol ao sul, componente leste–oeste nula e comprimento de 0,50 a 0,65 da altura. A faixa escura sob o tecido das bandeiras não basta para medir a sombra no solo. Sem a base dos eixos do mundo, a altura real e a escala da projeção no chão, **a conformidade geométrica permanece sem confirmação**. As sombras laterais da referência artística não são a meta direcional.

## Parecer independente e prioridades

**Reprovado, 18/30, média 1,80, sem zeros.** A quarta versão obteve 17/30. A profundidade passou de 1 a 2. Comparando longe e grande nas duas versões, os edifícios superiores perdem contraste e a frente continua legível. No açude, os reflexos ficaram mais curtos e variados. Em choque, o vermelho e o azul ainda se separam de imediato, mesmo entre as linhas em contato. A seca coincide entre vila e a referência, mas os contadores mostram 2:39 e 0:44, respectivamente. A hora solar não pode ser confirmada só por esses valores.

- **P0** — Nenhum bloqueio visual comprovado.
- **P1** — Os corpos da infantaria ainda parecem cópias em formação. Variar proporções de tronco e ombros, distribuição de peso e guarda conforme a arma. Conferir as silhuetas no zoom de passo3.
- **P1** — A preparação e a recuperação ainda coincidem em boa parte da frente. Nos ticks 57 a 62, a mudança entre passo1 e passo2 concentra a descida das espadas em 100 ms. Introduzir diferenças de antecipação e recuperação por soldado, preservando o momento do dano. Verificar pés e transferência de peso durante um ciclo inteiro. Os seis quadros cobrem 500 ms e não permitem medir fluidez contínua.
- **P2** — Em panorama, reduzir a perda de contraste que clareia os telhados da última rua. Em vila, manter as últimas casas acima do menu e dar margem ao pátio superior. Diferenciar cumeeiras e anexos das oficinas de palha. Suavizar a mancha quase preta ao lado da interrogação.

Faltam cinco pontos para 23/30. Mesmo que pessoas e movimento cheguem a 2, faltariam três. Uma meta verificável seria distinguir as oficinas em silhueta, enquadrar o conjunto com as mesmas margens úteis da referência e dar aos materiais marcas de uso específicas, como desgaste em soleiras e variação entre fiadas de telha. Para atribuir 3, conferir cada resultado lado a lado em novas capturas do jogo.
