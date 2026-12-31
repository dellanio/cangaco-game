# RV16 · Leitura do combate e luz do sertão

A comparação parte da RV15 publicada em 782a261. A primeira leitura da RV16 marcou 23/30, com três impedimentos de arte em sombras humanas, reflexos e silhuetas. A segunda leitura marcou 21/30, aprovou as sete comparações técnicas e não encontrou P0 ou P1. A terceira rodada trabalhou a sobreposição entre telhas, a vegetação, as cores da terra e o movimento de ombros sem mudar os instantes de ataque. A terceira leitura marcou 22/30. A quarta rodada suavizou o giro da cavalaria fora dos golpes, ajustou o contato à base retangular das oficinas e reduziu o contraste do solo à distância. A captura panorâmica adicional mostra a vila com zoom de 30 pixels por célula, preservando a câmera original dos pares. A quarta leitura marcou 17/30 e apontou recuperação sincronizada e pouco contraste entre planos. Os quatro primeiros pareceres foram independentes entre si. O avaliador da quarta rodada voltou a analisar as imagens da quinta para comparar os resultados com o mesmo critério.

## Decisões

- As duas posições inferiores da máscara de visibilidade continuam indicando a ferramenta e o projétil. As duas seguintes descrevem a classe visual. Em câmera distante as abas ganham perfis distintos, e as armas ganham espessura. O mesmo cálculo é utilizado no passe de profundidade. A classe não altera a decisão do combate.
- A telha utiliza a orientação do beiral para modular as normais. As derivadas de tela limitam os detalhes muito finos. No segundo passe a rugosidade varia por peça e o brilho diminui nas juntas. A palha conserva seu acabamento.
- A projeção da luz mantém o ângulo de 57,5 graus e a direção norte. A sombra de contato tem largura variável entre pés, ombros e aba. O escurecimento adicional das construções diminui na extremidade. A projeção oblíqua da referência contraria K-ARTE-LUZ-E-TAIPA.
- A umidade e a areia interrompem a linha escura da margem. O pó se acumula nas reentrâncias da base dos objetos e perde força na chuva.

## Quinta rodada

A recuperação da lâmina e da haste varia com a identidade da pessoa. A curva t + a·t·(1−t), com |a| ≤ 0,88, preserva os extremos e tem derivada positiva. Assim o braço pode voltar mais cedo ou mais tarde entre os golpes sem deslocar o instante de impacto. A guarda usa flexão do tronco e transferência de peso. A perspectiva atmosférica reduz o contraste das construções e da vegetação atrás da tropa no zoom distante, antes da névoa de guerra. O recorte dos riscos de vento na água ficou mais curto. A primeira compilação dessa rodada falhou na variante de carga do shader. A declaração da classe foi movida para o trecho comum e as capturas foram refeitas.

## Sexta rodada

Na quinta leitura o mesmo avaliador marcou 18/30. O contraste entre planos melhorou, mas o meio segundo de combate continuava mostrando guardas muito parecidas. Na sexta rodada as proporções dos ombros, a distribuição do peso e as dobras do chapéu variam conforme a identidade do infante. A guarda de haste avança o ombro e a de lâmina usa apoio lateral. O telhado conserva a diferença entre fiadas, com tons de fornadas distintas e cal nos encaixes. A palha ganhou variação por feixe. O contraste dos telhados é mantido no panorama e só recua nas vistas distantes. O mesmo avaliador recebeu 21 quadros e os controles da sexta versão.

## Sétima rodada

O parecer anterior registrou 19/30. Na frente de combate, dois soldados repetiam juntos o mesmo corte de seis em seis passos. A lâmina já tinha um corte de ida e um revés. A haste tinha uma estocada alta e outra baixa. A animação agora escolhe a primeira metade do ciclo pela paridade do último caractere da identificação do soldado. A variação de ritmo considera a guarda em uso. Todos continuam atacando nos instantes definidos pela simulação. Dois combatentes que batem ao mesmo tempo podem continuar acertando o alvo no mesmo quadro. O teste compara a fase de dois personagens durante quatro golpes. O mesmo revisor recebeu a nova sequência.

### Verificação da sétima rodada

O primeiro ensaio desta rodada marcou 20/30 sem falhas graves. O teste de corpo detectou que uma guarda diferente também alterava o contador do primeiro golpe. A correção conserva o contador inicial em zero e desloca a amostragem do clipe duplo por meia volta ao enviar a pose de guarda ao renderizador, tanto no clipe atual quanto no anterior durante a transição. O teste original foi preservado. O teste novo exige coincidência dos contatos por quatro ciclos, alternância de guarda e contadores iguais. As capturas e a avaliação foram repetidas depois da correção.

## Custo da cena e verificação no navegador

As chamadas de desenho permaneceram iguais nos seis pares. A margem recebeu mais tufos, com uma pequena variação de triângulos. O navegador utilizou Chromium, WebGL 2 e SwiftShader. Cada par conserva câmera, perfil leve, semente e passo. Os quatro cantos do minimapa receberam a verificação de destino do ponteiro. A folha de fonte remota opcional falhou e a tipografia local permaneceu na tela.

| Cena | Tela | Passo | Chamadas | Triângulos RV15 → RV16 |
|---|---|---|---|---|
| vila | 1366 × 768 | 29010 | 15 | 142744 → 142828 |
| vila | 1920 × 1080 | 29010 | 15 | 184168 → 184252 |
| choque | 1366 × 768 | 56 | 12 | 180460 → 180460 |
| choque | 1920 × 1080 | 56 | 13 | 216412 → 216628 |
| fase-04-boqueirao | 1366 × 768 | 0 | 11 | 102009 → 102009 |
| fase-04-boqueirao | 1920 × 1080 | 0 | 11 | 104289 → 104373 |

## Controles do perfil alto

Em 1920 × 1080, câmera fixa, passo 29.010, o roteiro desligou cada parcela pelo shader do navegador de teste. O executável distribuído não inclui esses interruptores. O índice controles.json contém os hashes. Os nomes são relativos ao pacote de evidências.

| Variante | Mudança em relação à referência da rodada | Pixels diferentes |
|---|---|---|
| ab0 | Repetição | 16 |
| ab1 | Sem modulação de poeira e depósito adicional | 1.211.906 |
| ab2 | Normais geométricas | 1.158.304 |
| ab3 | Rugosidade fixa | 777.405 |
| ab4 | Sem oclusão do material | 314.446 |
| ab5 | Sem recepção da sombra direcional | 71.663 |
| ab6 | Sem prolongamento do contato | 29.449 |
| ab7 | Sem os dois efeitos anteriores | 95.555 |
| ab9 | Sem céu rasante na água | 16.726 |
| aces | ACES em lugar de AgX | 1.584.102 |

A repetição difere em um nível por canal no máximo, no retângulo de 16 × 35 px dos controles de tempo. As contagens mostram a extensão da mudança. O julgamento visual está nos pareceres técnicos. Os caminhos registrados em pares.json e controles.json partem da raiz do pacote de evidências.

Cinco técnicas continuam fora do escopo desta câmera. A pele ocupa poucos pixels para dispersão subsuperficial. A água agitada e o ângulo alto reduzem a relevância de reflexos planares. A água turva esconde o fundo necessário para cáusticas. A atmosfera volumétrica pode interferir na leitura da névoa de guerra. O brilho difuso de fontes emissivas pode encobrir sinais rápidos de tiro e de equipe.

## Limites

A sequência dos passos 57 a 77 amostra 2 s de movimento. As aberturas das fases não demonstram a conclusão da campanha. As medições não estimam FPS ou VRAM em GPU física. O resultado do avaliador é técnico e artístico, sujeito à revisão do operador.

## Parecer final da RV16

**Reprovada para integração.** A sétima leitura marcou 20/30, com 2 em cada critério, sem P0 ou P1 e com benefício visual nas sete comparações aplicáveis. A meta é 23/30. A RV15 teve 22/30 com outro revisor. A variação entre avaliadores impede interpretar os dois pontos como medida objetiva de perda de qualidade. O mesmo revisor acompanhou as rodadas quatro a sete, com 17, 18, 19 e 20 pontos. A rodada inicial atingiu 23, mas conservava impedimentos graves.

A [avaliação por critério](leitura-7.json) e o [parecer técnico](tecnicas-7.md) detalham os limites. A captura panorâmica mantém a vila na área útil. A câmera de comparação a 44 pixels por célula ainda corta parte do conjunto. A sombra direcional melhora o volume dos objetos. A medição da sua proporção depende dos testes geométricos do projeto.

### Próximo ciclo proposto

1. Medir o retângulo útil acima do menu nas duas resoluções e testar o enquadramento automático ao abri-lo. Preservar a câmera controlada pelo jogador e manter as capturas fixas para comparação.
2. Alterar as malhas originais das oficinas com anexos e cumeeiras adequados a cada ofício. Conferir a identificação por contorno em uma série sem cor e sem rótulos.
3. Mapear o desgaste de beirais, soleiras e bancadas nas superfícies de uso. Conferir os detalhes da mesa na sombra, repetindo as comparações com e sem cada técnica.

O próximo aceite exige novas imagens e nova avaliação independente. O resultado desta rodada permanece registrado.
