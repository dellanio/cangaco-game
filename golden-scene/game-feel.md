# Game feel — cangaço RTS, migração Phaser → Three.js

Alvo: `95-migracao-threejs/` · Modo: POC · Dono: GameDesigner · Data: 2026-10-28

**Destino deste arquivo:** o Builder copia para `95-migracao-threejs/golden-scene/game-feel.md`, porque o gate de game feel (`fabrica-game-qa`) lê os itens CORE/GÊNERO de lá. Hoje o alvo da migração **não tem `golden-scene/` nem `tuning/`** — sem este arquivo o gate não tem o que aferir.

**Não confundir com** `30-build/golden-scene/game-feel.md`: aquele é o contrato do *spike de duelo 3D* (2 unidades, 6 HP, cena única) e **não** vale para o RTS. Este é o contrato do RTS (economia, serf, prédios, 61+ unidades, névoa, paz, IA).

## 0. Fontes das regras (nada aqui é novo balanceamento)

| Fonte | O que vem dela |
|---|---|
| `95-migracao-threejs/docs/GDD.md` | Regras do jogo: §1.2 loop micro, §2 controles, §7 UI, §9 tema, **§10 feedback e sensação** (a lista de eventos verificáveis), §11 balanceamento |
| `20-spec/migracao/CICLO-ESCARAMUCA.md` | Ciclo fiel **medido** (4.500 ticks, seed 20260920), modos, entrada, marcos em tick, limites declarados |
| `20-spec/migracao/AREA-E-DECISOES.md` | Animação: só existem clips walk/run; trabalho/colheita/combate usam pose parada + indicador original (D-057) |
| `30-build/CUIDADOS-CLAUDE-MIGRACAO.md:5-11` | Sim congelada byte a byte; se exigir mudança de sim, parar e escalar |

Inviolável: **a sim não muda**. Toda regra abaixo é de **apresentação, entrada e feedback** — se uma linha minha exigir tocar `src/sim/**` ou `data/*.json`, é erro meu, não seu.

## 1. Pilares de feel do alvo (verificáveis, filtro de corte)

1. **Toda ação do jogador responde no mesmo frame** — marcação, prévia e recusa visível na hora; nenhuma ação é silenciosa (GDD §10, CICLO §3).
2. **O estado do mundo está sempre legível** — quem trabalha, o que carrega, o que falta, o que está bloqueado; rótulos e indicadores não escondem pés, obras ou o que está sob o HUD.
3. **O mesmo gesto produz o mesmo resultado** — determinismo sim + entrada preservada; o jogador nunca vê o jogo decidir diferente do que ele mandou.

## 2. CORE — sempre (o gate bloqueia item CORE ausente)

| # | Item | Regra | Evidência exigida |
|---|---|---|---|
| C1 | Feedback de ordem militar | Ordem aceita = marcador no mesmo frame; ordem recusada = **motivo em uma linha ao lado do cursor** (§10); a recusa nunca move tropa | Print por recusa: paz (`em-paz`), ferramenta ativa, ordem sem caminho |
| C2 | Seleção e caixa | Clique seleciona; arrasto ≥8 px de mundo vira caixa; Shift soma; civil **nunca** recebe ordem direta (CICLO §3 passo 02) | Print de seleção simples, caixa e soma; caso de recusa de civil |
| C3 | Plantar | Marcação no mesmo frame do clique; **sem débito no clique**; custo e falta no cursor (§10 "erro: a planta vermelha diz por que não pode") | Vídeo clique→marcação→debito ao confirmar |
| C4 | Rua em arrasto | Prévia tile a tile durante o arrasto + custo acumulado no cursor; 1 arrasto = 1 comando | Vídeo do arrasto completo com prévia |
| C5 | Trabalho visível | Quem trabalha mostra estado; sem clip real (D-057) vale **pose parada + indicador original**, nunca silêncio | Print de serf carregando (recurso visível na mão) e de laborer martelando |
| C6 | Cadeia da obra | 3 estágios derivados de HP (marcado → madeira → completo) + feedback de conclusão (botão novo do menu pisca 1×, som) | Print dos 3 estágios + print do piscar |
| C7 | HUD pulsa | Recurso entrando no armazém → pulso curto no número do HUD; comida/fome com ícone **depois** da tentativa falha (§10) | Print do pulso com número antigo e novo |
| C8 | Estado da partida | Pause (`P`) e velocidade (1×/2×/3×) com rótulo visível; ocultar a aba pausa e voltar **não** retoma; pausa congela sim e animação | Vídeo pausar→2 s→retomar; print do rótulo de velocidade |
| C9 | Minimapa clicável | Clique no minimapa move a câmera para o ponto; **nenhum HUD sobreposto intercepta o clique** (ver §5, AJCF-R03) | Print + assert de hit-test no alvo (60,70) e no canto |
| C10 | Legibilidade | Alvo clicável ≥44 px; rótulos não cobrem pés, obras ou o HUD; unidades e prédios com silhueta legível em escala de cinza | Print 1440×900 e 390×844 do mesmo momento |
| C11 | Erro sempre explicado | Bloqueio de insumo, saída cheia, rota inexistente,Downloads de estoque: uma linha, no lugar certo, com o que fazer | Print de um erro por tipo |
| C12 | Reinício / continuar | Continuar carrega a partida salva; reiniciar <3 s; derrota e vitória com tela e relógio parado | Vídeo dos dois caminhos + tempo medido |

## 3. GÊNERO — o que marca e o que é N/A (com motivo)

| Item | Valor | Motivo / limite |
|---|---|---|
| N4 | Hit-stop | **N/A** — RTS de间接a: o jogador lê a fila e o HUD, não o impacto de um golpe isolado; hit-stop rouba leitura do ciclo de 10 Hz |
| N5 | Screen shake | **N/A, amplitude 0** — a câmera é de comando; tremor em RTS de aldeia quebra o leitura de seleção |
| N6 | Knockback / stun | **N/A** — não existe na fonte; não inventar |
| N7 | Partículas de impacto | **OPCIONAL, teto 3 por evento, ≤2 Hz** — só poeira de passo e faísca de martelada; sem flash de tela inteira |
| N8 | Câmera de herói | **N/A** — não há personagem controlável; a câmera é ortográfica 3/4 com pan, zoom e **sem** orbitar livremente |
| N9 | Coyote time / input buffering | **N/A** — não há pulo nem controle direto de herói; buffering só para o clique de UI que reconfirma |
| N10 | Construção/upgrade com pico visual | **OPCIONAL** — a construção já tem 3 estágios derivados de HP (C6); não somar efeito decorativo |
| N11 | Música adaptativa | **N/A** — sem loop adaptativo; música desligada por padrão (economia de carga e foco) |
| N12 | Áudio mínimo | **OBRIGATÓRIO quando habilitado**: input, confirmação, erro, produção, conclusão, vitória/derrota. Sem som, todo sinal visual permanece (GDD §10) |

## 4. Acessibilidade (sempre)

`prefers-reduced-motion: reduce`: sem poeira, sem flash, sem shake, sem oscilação de idle; **preservar** HUD, indicadores de estado, rótulo de HP e o aviso de fome. Sem flash acima de 3 Hz em nenhuma configuração. Pausa disponível a qualquer momento. Opção "Sem som" não altera a simulação.

## 5. INDICADORES — nunca "o jogo é divertido"

### 5.1 Onboarding do ciclo econômico (já medido, sonda headless 4.500 ticks, seed 20260920, modo Escaramuça)

Tick = 100 ms (10 Hz). Fonte: `CICLO-ESCARAMUCA.md` §3, oráculo executado. **É tempo de simulação, não tempo de parede; é o roteiro exato, não prazo universal.**

| Marco | Tick | Seg. de sim | Comentário |
|---|---:|---:|---|
| Primeiras plantas | 1 | 0,1 | o jogador planta antes de qualquer coisa |
| Primeiro treino começa | 226 | 22,6 | dentro da janela de 30 s |
| Primeiro civil nasce | 376 | 37,6 | **depois** da janela de 30 s |
| Casa (33,27) completa | 482 | 48,2 | **primeiro ciclo fechado visível** |
| Casa ocupada | 519 | 51,9 | |
| Rua inteira pronta | 1289 | 128,9 | |
| Serraria completa e ocupada | 1600 / 1675 | 160,0 / 167,5 | |
| Primeira entrega de pedra ao armazém | 1853 | 185,3 | **primeiro pulso do HUD (C7)** |
| Primeira entrega de tábua | 2019 | 201,9 | |
| Tábua acima das 40 iniciais | 3668 | 366,8 | |

**Leitura de design (é o achado, não um defeito do port):** o ciclo econômico fecha em **48,2 s** e o primeiro pulso de HUD — o feedback de "recurso entrando no armazém" do GDD §10 — só chega em **185,3 s**. O macro loop (economia) é de escala de sessão (8–12 min), não de 30 s.

**Por isso o critério da fábrica ("divertido nos primeiros 30 s") tem de ser avaliado no loop micro, não no macro:** no modo Escaramuça, com 27 militares do jogador e paz de 6000 ticks, `MoveUnits` já responde durante a paz (CICLO §3 passo 03) — selecionar tropa → ordenar marcha → ver a unidade andar é um loop fechado em **segundos**, e é o que a tela de abertura precisa entregar. O macro loop é o segundo tempo da sessão, com o ciclo faithful acima como linha de base.

### 5.2 Indicadores de jogo (a medir em playtest humano; ainda **sem prova**)

Nada aqui foi medido. Se o playtest não rodar, o item fica **"sem prova"** — não vira nota, não vira opinião.

| # | Indicador | Como medir | Meta POC |
|---|---|---|---|
| I1 | Tempo até a primeira ordem militar | Cronômetro do primeiro comando do jogador até o primeiro deslocamento na tela | ≤ 60 s do início da partida |
| I2 | Tempo até a primeira entrega entendida | Cronômetro até o jogador **perceber** a entrega (HUD pulsa e ele reage) | ≤ 120 s |
| I3 | Erro de cliques | Cliques em ordem recusada por minuto | ≤ 2/min |
| I4 | Arrependimento de ordem | Quantas vezes o jogador desfez uma ordem logo depois de dar | registrar, sem meta |
| I5 | Leitura de carga | % do tempo em que o jogador consegue dizer qual serf leva o quê | ≥ 80 % |
| I6 | Compreensão de bloqueio | Nº de vezes o jogador abriu painel/erro e entendeu o que falta sem ajuda externa | registrar |
| I7 | Pausa compreendida | Erros ao pausar/retomar (não percebe que pausou) | 0 |
| I8 | Determinismo percebido | Mesma seed + mesma sequência de ordens → mesmo resultado entre Phaser e Three | 100 % dos casos medidos |
| I9 | Erros de console | Contagem por partida | 0 |

Evidência de I1–I9: `40-verificacao/gate-feel/` com print/vídeo por item e a tabela preenchida; playtest mínimo: 3 pessoas, 1 partida cada, mapa 1440×900.

## 6. Gate de game feel (fabrica-game-qa) — como rodar neste alvo

O gate bloqueia se **qualquer item CORE ausente** ou item de GÊNERO marcado violado. Roda item a item, com print/vídeo.

| Gate | Verifica | Bloqueia se | Evidência |
|---|---|---|---|
| **G1 Loop** | menu → novo jogo → plantar → ver laborer trabalhar → ver entrega no HUD → continuar/reiniciar | softlock ou etapa sem feedback | `40-verificacao/gate-feel/G1-*.png` + vídeo de 1 partida |
| **G2 Feedback** | C1–C12 item a item | qualquer CORE sem evidência | uma linha por item, com print |
| **G3 Legibilidade** | 1440×900 e 390×844; alvo ≥44 px; rótulos não competem com HUD; minimapa clicável | legibilidade reprovada | prints lado a lado |
| **G4 Determinismo** | mesma seed + mesmas ordens → mesmo resultado | divergência | `determinismo` + tabela |
| **G5 Acessibilidade** | `prefers-reduced-motion` respeitado; pausa; sem flash >3 Hz | violação | vídeo com e sem a preferência |
| **G6 Performance** | ≥50 fps com equipamento/viewport registrados (3D); p50 + frame time p95/p99 | estouro | relatório no host — **SwiftShader é aviso, não prova** |
| **G7 Mobile** | 390×844 é **diagnóstico** nesta fase | não bloqueia até o alvo ser mobile | print |

**Rota de comandos deste alvo** (o `package.json` do clone não tem `test:e2e`/`perf`/`visual`/`assets:check` da skill — usar o que existe):

| Intenção | Comando real em `95-migracao-threejs/` |
|---|---|
| Suíte nativa | `npm test` (e `npm run test:transladado` para a suíte do Three) |
| Sim sem render (base do balanceamento) | `npm run sim` |
| Determinismo | `npm run determinismo` |
| Captura de tela / vídeo | `npm run shot` · `npm run shot:todos` · `npm run shot:dist` |
| Verificação rápida do host | `npm run verify:rapido` · `npm run verify` |
| Orçamento de assets 3D | `npm run assets:three` |
| Build | `npm run build` · `npm run build:three` |
| Escara o playbook da abertura | `tools/geometria-da-abertura.mjs` |

**Lacuna que o gate vai bater:** não existe `tuning/balance-targets.json` no alvo da migração (o `tuning/` do spike é do duelo). Sem faixas, o gate de balanceamento não tem contra o que comparar. **Precisa ser escrito pelo GameDesigner** (é minha lane) — item do próximo card, nãoBlocking do G1–G5.

## 7. Riscos que este gate já vai encarar (detalhe em `20-spec/RISCOS.md`)

| ID | Origem | Por que é risco de **feel**, não de gosto |
|---|---|---|
| AJCF-R03 | minimapa: `.aviso-tempo` intercepta o clique no alvo (60,70) e no canto 0/127 | quebra C9 e C11 (o jogador clica e nada acontece, sem motivo) |
| MIG-V-01 | unidades renderizadas gigantes ocultam a vila | quebra C10 (legibilidade) — e é falha de transformação, não de gosto |
| MIG-V-02 | enquadramento inicial difere entre engines | quebra C3/C10 e a comparação de paridade |
| MIG-V-03 | rótulos se sobrepõem e competem com o HUD | quebra C10 e C11 |
| D-057 | trabalho/colheita/combate sem clip real | obriga C5 (indicador) e proíbe proxy silencioso |
| MIG-C-03 / 008F-R07 | mobile e touch não homologados | G7 fica diagnóstico |
| 008F-R04 | Lighthouse performance 55 (<85) em SwiftShader | não é gate de GPU; prova real é no host |

## 8. O que este documento **não** decide

- Nota visual e fidelidade sprite→3D: Designer/Revisor + ArtDirector.
- Economia, balanceamento e tempo de partida: GDD §11, já vigente.
- Sim, IA e paz: byte a byte congelados (D-057).
- Performance final de GPU: operador no host.
