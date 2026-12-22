# Revisão crítica da reconstrução visual

**22 de dezembro de 2026, sobre o commit `0e0c693`.** Avalia o [prompt original](prompt-reconstrucao-visual-three.md) e a [proposta](2026-12-22-reconstrucao-visual-three.md). O resultado prático está no [prompt para o /goal](prompt-goal-reconstrucao-pianco.md). Nada foi implementado.

## Veredito

A direção de arte da proposta é boa e deve ser mantida. O plano, como está, não entrega o jogo pedido, por três motivos:

1. **O gargalo de desempenho é o processador, e a proposta proíbe mexer na parte da simulação que o causa.**
2. **A batalha e o roteiro da campanha não fazem parte do plano**, embora sejam o que mais falta ao jogo.
3. **A aprovação depende de coisas que uma execução autônoma não tem**: dez participantes humanos e duas placas de vídeo que não existem nesta máquina.

## 1. O que medi

Máquina: Ryzen 7 5800H, RTX 3060 Laptop e Radeon integrada. Uma corrida por cenário, então os valores são ordem de grandeza.

### Simulação sozinha, sem desenhar nada

Cenário: `bench-sim.cjs` na fase 8, com 100 passos. O jogo dá 10 passos por segundo: em 1× cada passo dispõe de 100 ms; em 3×, de 33 ms.

| Unidades no fim | Tempo por passo | 1× | 3× |
|---:|---:|---|---|
| 162 | 5,7 ms | cabe | cabe |
| 330 | 16,2 ms | cabe | cabe, usando metade do processador |
| 614 | 56,0 ms | cabe, com engasgos | não cabe |
| 991 | 132,5 ms | **não cabe** | não cabe |

O custo cresce quase com o quadrado do número de unidades. No perfil com 1.000, duas funções somam 51% do tempo:

- `inimigoEncostado` (27,7%): cada soldado percorre todas as unidades do mapa para saber quem está ao lado.
- `sistemaDoEmpilhamento` (23,4%): procura de unidades no mesmo tile.

As duas perguntam apenas sobre tiles próximos. Um índice por tile deve responder o mesmo gastando muito menos, sem mudar o resultado do jogo. O ganho exato ainda precisa ser medido.

### Jogo completo no navegador, a 1600 × 900

| Cenário | Placa | FPS | Processador por quadro (p95) | Chamadas | Triângulos |
|---|---|---:|---:|---:|---:|
| 300 unidades extras, registro antigo | Radeon integrada | 41,8 | 24,3 ms | 609 | 3,03 mi |
| 300 unidades extras, hoje | RTX 3060 | 41,4 | 25,8 ms | 609 | 3,03 mi |
| Fase 1, hoje | RTX 3060 | 60 | 6,6 ms | 130 | 4,09 mi |

Trocar para uma placa muito mais forte não mudou o FPS. **Nesse cenário o limite é o processador**: simulação, 609 chamadas de desenho e um animador por personagem. Reduzir chamadas e animar na placa ajuda; trocar texturas e sombras, não.

## 2. Inconsistências da proposta

| Ponto | Problema | O que faço no novo prompt |
|---|---|---|
| Meta de 1.000 unidades em partida | A simulação não acompanha nem em 1× | Meta do jogo: 300 a 60 FPS. 600 é objetivo de esforço. 1.000 vale só para o desenho isolado |
| "Sem alterar `src/sim`" | Impede corrigir a causa medida e melhorar a batalha | Libera a simulação em blocos separados do visual, com teste de resultado idêntico na otimização |
| Homologar em GTX 1660 Super e RX 6600 | Essas placas não estão aqui | RTX 3060 como referência e Radeon integrada como piso |
| Teste de 500 ms com dez pessoas | Uma sessão autônoma não consegue fazer | Prancha de silhuetas, tons de cinza e revisão das capturas. O teste com pessoas fica para você |
| Parar na fase 0 | Contradiz o pedido de rodar por horas até o fim | O `/goal` segue. Você corrige o rumo por `STEER.md` |
| Descartar 100% do visual | Você agora pede para preservar a identidade visual | Malhas, materiais, luz e terreno são novos. Ficam as cores dos bandos, o cordel, a moldura do painel, os nomes e as silhuetas regionais |
| Cores novas dos bandos (`#C43938`, `#2468C0`…) | O tema já define `#D64B3F`, `#3F72D6`, `#3FA14A` e `#D6B43F` | Usa as do tema |
| Relevo no desenho e no clique | O GDD diz "sem elevação"; o `CLAUDE.md` manda clicar no plano Y=0 | Relevo só visual. A célula lógica continua mandando, com teste de ida e volta |
| Direção da luz | GDD §9.4 diz "de cima à esquerda"; `CLAUDE.md` §9 declara essa luz obsoleta | Vale a do `CLAUDE.md`: de cima, levemente do sul |
| Época | GDD diz "atemporal"; você escolheu 1930 | 1930 como referência material, sem data nem pessoa real |
| Multiplayer | GDD §13 diz que não existe, mas existe e funciona | O novo 3D precisa manter salas, convite e visão por lado |

## 3. Excesso de engenharia

- **Impostores de oito vistas com animação:** exigem gerar, guardar e manter milhares de quadros. Uma malha simples de até 300 triângulos por personagem distante cabe no orçamento da própria proposta (1.000 × 300 = 300 mil).
- **Camada para uma futura troca por WebGPU:** não ajuda o jogo de hoje. Fica fora.
- **KTX2/Basis obrigatório:** as ferramentas não estão instaladas. Só entra se a memória medida exigir.
- **Simulação em outra thread:** pode suavizar engasgos, mas não aumenta quantos passos cabem por segundo. Primeiro o índice por tile; depois se mede.
- **Cinco corridas de 60 s por cenário em cada fase:** consumiria horas em medição. Duas corridas curtas por bloco e a bateria completa no fim bastam.

## 4. Batalha: nosso jogo e o KaM

Comparado com o clone em `731a8a47a`, somente leitura. A base já é boa: chance de acerto, frente/flanco/costas, arco e alcance dos atiradores, projéteis que voam, escudo, investida, fome, torre, cerco e padre.

**A maior diferença é o grupo.** No KaM a tropa é um grupo que lembra a ordem. No nosso, cada ordem é uma lista solta de soldados, e o grupo deixa de existir depois do clique.

| # | O que falta | No nosso jogo | No KaM |
|---|---|---|---|
| 1 | **Atirador obedecer à ordem de atacar** | O botão direito num inimigo faz os atiradores **marcharem até o tile dele**, onde nem conseguem atirar (`src/ui/ordem-militar.ts`; a simulação recusa `unidade-a-distancia`) | Avançam até o alcance, viram e atiram (`src/units/KM_UnitGroup.pas:1040-1077`) |
| 2 | **Grupo permanente** | Não existe em `GameState` | Líder, colunas e ordem lembrada (`src/units/KM_UnitGroup.pas:25-31`) |
| 3 | **Parar, dividir e juntar** | Previstos no GDD §2.4, sem comando nem botão | `:1494`, `:1724`, `:1514` do mesmo arquivo |
| 4 | **Ajudar o companheiro atacado** | Só luta quem está encostado; o resto assiste | Os ociosos vão até os agressores (`:925-987`) |
| 5 | **Continuar contra o grupo inimigo** | Morto o alvo, o soldado fica ocioso | Passa ao inimigo mais próximo daquele grupo (`:1102-1113`) |
| 6 | **Refazer a fileira após baixas** | Não há | Reordena e retoma a ordem (`:792-835`) |
| 7 | **IA atacar em formação** | Cada soldado recebe o alvo e vai sozinho (`src/sim/systems/ia-campanha.ts`) | Ataca por grupos |
| 8 | **Investida por fileiras** | Não achei o atraso entre fileiras | Cada fileira sai 5 passos depois (`src/units/actions/KM_UnitActionStormAttack.pas:48`) |

O item 1 é defeito, e dos mais visíveis. Os itens 2 a 7 dependem do grupo, por isso ele vem antes.

**Não copiar:** multiplicadores de 1× a 5× por direção e ausência de limites na chance de acerto. As nossas regras (três faixas, 8% a 92%, vida e cadência dobradas) são decisões registradas. O KaM também não tem moral nem veterania, e não proponho criar.

## 5. Campanha: a história não chega ao jogador

As dez fases rodam, com objetivos, ondas, reforços e IA. Mas o [roteiro da campanha](../../pianco-campanha-10-missoes.md) está só em parte no jogo:

- **Nenhum "Fecho" das missões aparece.** A morte de Dona Esperança, a revelação de Januária e o desfecho em Cabedelo não existem nos dados. O fim de fase mostra um texto genérico.
- **Os personagens quase não existem.** Januária e Vicente são citados em textos de abertura; Severino e Dona Esperança, em nenhum.
- **Itabaiana (7):** o texto diz que Vicente foge se a rota não for cortada. Não encontrei regra de fuga na simulação.
- **João Pessoa (9):** o portão que Januária abre "por pouco tempo" é uma passagem fixa do mapa.
- **Cabedelo (10):** o roteiro pede impedir o embarque; o jogo usa apenas um prazo.
- **Erro no roteiro:** a matriarca é "Dona Josefa" na primeira citação e "Dona Esperança" em todas as outras. Adoto Dona Esperança.

## 6. Ferramentas e créditos

- **Meshy:** o perfil ativo (`conta2`) tem **755 créditos**, não 1.000. Pela estimativa anterior do projeto, de cerca de 40 por personagem completo, 29 unidades custariam perto de 1.160.
- **Saída:** Meshy para poucos corpos-base e um cavalo; Blender para roupas, chapéus, armas, ferramentas, prédios e variações. É também o que o GDD §9.5 manda: civis são "um corpo com uma ferramenta diferente na mão".
- **Blender 5.2.2, Codex e `agy`** estão instalados.

## 7. Ordem recomendada

1. Índice por tile na simulação, com resultado idêntico.
2. Recorte visual jogável, que define o padrão de qualidade.
3. Atiradores e grupo permanente.
4. Núcleo do desenho, terreno, água, névoa e vegetação.
5. Os 30 prédios e a cadeia produtiva.
6. As 29 unidades e a batalha na tela.
7. As dez fases, com roteiro completo.
8. Efeitos, acabamento e medição final.

O novo jogo nasce em `/sertao.html`. As páginas `/` (2D) e `/three.html` (3D atual) continuam funcionando para você comparar.

## 8. O que esta revisão não provou

- As medições são de uma corrida por cenário.
- Não joguei as dez fases; a análise da campanha vem dos dados, do código e do roteiro.
- O custo real do Meshy precisa ser confirmado antes de cada lote.
- O ganho do índice por tile é esperado, não medido.
