# Piancó, Ferro e Mandacaru · Reconstrução jogável em Three.js

## Como iniciar

**Este arquivo é uma proposta para o Claude Code.** Abrir, anexar ou revisar o texto não inicia a obra. O comando abaixo encomenda os nove blocos, inclusive mudanças na simulação, uso de créditos Meshy e envio de commits ao GitHub nos limites do §2. Use-o apenas para essa execução completa.

Na pasta `D:\projetos\fabrica\pianco-3d-spike\.mig\claude-igreja`, sem outra sessão editando a árvore, cole somente o comando abaixo.

```text
/goal Execute por completo, sem pedir aprovação, os blocos B0 a B8 de docs/propostas/prompt-goal-reconstrucao-pianco.md, na ordem do §5, com as autorizações e os limites do §2, as decisões do §3 e o método do §4. Releia o arquivo inteiro ao iniciar e após cada compactação; o placar e o fim do PROGRESS.md dizem onde continuar. Falha, dúvida ou bloqueio num item não encerra a meta: registre, avance em outro item independente e volte depois.

A meta termina apenas de um destes três modos, provado nesta conversa:

(A) ENTREGA INTEGRAL. O turno final reúne, para um único HEAD e com `git status --short` vazio, a saída real e o código 0 de: `npm run verify`, `npm run build:sertao`, `npm run shot:todos`, `npm run determinismo -- tests/fixtures/gravacao-combate-20min.json --ate 12000`, `npm run test:longo`, `npm run selo:longo` e `node tools/sertao/placar.mjs --final`. O placar mostra os aceites de B0 a B8 cumpridos, 30/30 prédios, 29/29 unidades, 28/28 mercadorias, 8/8 itens de batalha e 10/10 fases, cada linha com evidência verificável. O turno traz também a tabela de desempenho por GPU comparada às metas do §6, a régua visual do B8 nos dois perfis, a campanha jogada de 1 a 10 pela interface, os créditos Meshy gastos, o SHA enviado ao GitHub e o relatório final. A avaliação com pessoas fica listada como pendente do operador e não impede este fim.

(B) ENTREGA PARCIAL. Só vale depois que os nove blocos foram trabalhados e todo item independente foi concluído. Para cada requisito que faltar, a conversa mostra três correções distintas com resultado medido, ou a prova de um impedimento externo, além do código de saída real e do roteiro para repetir. A mensagem começa com "ENTREGA PARCIAL" e não declara sucesso. Tempo decorrido, contexto longo, tamanho da tarefa ou item não tentado não justificam este fim.

(C) PARADA DO OPERADOR. Existe AGENT_STOP na raiz e a mensagem confirma a parada.

Não vale reduzir o catálogo, pular ou afrouxar teste, mudar critério de aceite para caber no resultado, usar evidência antiga ou trocar evidência por afirmação.
```

Para corrigir o rumo sem parar, crie `STEER.md` na raiz com a orientação. Ela é lida entre um item e o seguinte. Para parar, crie `AGENT_STOP`: o hook do projeto bloqueia todas as ferramentas na hora. Apague o arquivo antes de retomar.

---

## 1. Missão

Reconstrua em Three.js o mundo, os prédios, as unidades, a batalha e as dez fases de Piancó. Quem joga deve conseguir levar a vila da primeira estrada ao desfecho em Cabedelo e entender por que suas decisões funcionaram ou falharam.

Trabalhe de forma autônoma, bloco a bloco. Não pare para pedir aprovação de arte ou fase. Jogue, abra as capturas, critique e corrija. Preserve simulação pura, determinismo e números nos dados em todas as etapas.

Comece por `docs/HANDOFF.md` e leia `CLAUDE.md` inteiro. Consulte `docs/GDD.md`, `pianco-campanha-10-missoes.md`, `docs/varredura-kam.md`, contratos vigentes e fim de `PROGRESS.md`, a [revisão crítica](2026-12-22-revisao-critica.md) e a [proposta técnica](2026-12-22-reconstrucao-visual-three.md). Este pedido define o escopo e as exceções explícitas. Nos demais pontos, siga `CLAUDE.md`, GDD, revisão e proposta, nessa ordem. Use as demais versões do prompt apenas como histórico.

## 2. O que o operador autoriza ao rodar este prompt

- Implementar todos os blocos, inclusive a Fase 0 da proposta, sem nova aprovação.
- Alterar `src/sim/` para desempenho, batalha e campanha, sempre em commits separados do visual.
- A qualquer momento, gerar imagens com Codex ou `agy` da máquina, modelos de unidades faltantes com Meshy (§7) e qualquer peça com o Blender local.
- Gastar **até 1.000 créditos do Meshy, limitado ao saldo existente** (755 era a referência de 22/12/2026, reconfira o saldo disponível). Nunca comprar créditos, trocar de conta ou fazer login.
- Criar a branch `reconstrucao-sertao` a partir de `master`, fazer commits locais e enviá-la ao GitHub (`dellanio/cangaco-game`, branch `3d/reconstrucao-sertao`) no fim de cada bloco. Para isso, configurar só neste repositório o remoto `origin` (`https://github.com/dellanio/cangaco-game.git`) e o portão de envio do projeto (`npm run hooks:instalar`).
- Atualizar o GDD onde ele contradiz as decisões abaixo, em commit próprio.
- No primeiro commit da branch, inclua apenas a documentação pendente de 22/12 e a revisão adotada. Confira `PROGRESS.md` e, em `docs/propostas/`, `2026-12-22-reconstrucao-visual-three.md`, `2026-12-22-revisao-critica.md`, `prompt-reconstrucao-visual-three.md`, `prompt-goal-reconstrucao-pianco_bkp.md` e este arquivo. Leia os diffs e os arquivos novos, delimite os trechos pertinentes e preserve alterações alheias. Se já estiverem versionados, dispense o commit vazio.

### Exceções às regras do projeto para esta execução

- Pelo §4 de `CLAUDE.md`, abra uma exceção para animar multidões na GPU e clicar no relevo visual desde que o clique devolva a mesma célula lógica.
- Para o §9, a arte 3D está autorizada. Siga a direção das skills `pianco-*`. As regras de sprites 2D não se aplicam a modelos 3D.
- Para o §13, faça os fechamentos completos em B2, B6 e B8, conforme o §8 deste documento.

### Limites

- Preserve `CLAUDE.md` e `.claude/`. Não use `git push --force`, `--no-verify`, `skip` ou `eslint-disable` para passar.
- Não toque em `95-migracao-threejs`, `.mig/aj-orb-int`, `.verif` ou na cadeia Hermes. Não use as portas reservadas 5199, 5201 e 5334 a 5344. Nunca encerre programa que você não iniciou.
- Use o clone do KaM apenas para leitura. Não publique o jogo. Mantenha credenciais e e-mail pessoal fora de arquivos e logs.

## 3. Decisões fechadas

Use os RTS medievais como referências de legibilidade e acabamento. Preserve as decisões a seguir.

1. Represente o **sertão paraibano por volta de 1930**, com bandos fictícios, sem figuras ou episódios reais e sem elementos medievais europeus.
2. Preserve os nomes de `data/theme-sertao.json`, os bandos em `#D64B3F`, `#3F72D6`, `#3FA14A` e `#D6B43F` e a interface de cordel com moldura de madeira, painel lateral e brasão. Use chapéu de palha nos civis e de couro de aba virada nos militares.
3. Crie do zero malhas, materiais, shaders, terreno, água, luz, câmera e efeitos. Não reaproveite GLB, textura ou shader do legado em `src/three/`, `public/meshy/` ou `assets/sprites/`. Reaproveite a lógica da interface em `src/ui/` e refine o acabamento.
4. Entregue `sertao.html` com código em `src/three/sertao/`, arte em `public/sertao-novo/` e build próprio `npm run build:sertao`. Mantenha `/` e `/three.html` funcionando, sem trocar a página padrão.
5. Use câmera ortográfica, norte para cima, sem rotação livre, inclinação inicial de 52° e zoom no cursor.
6. Use uma única luz, de cima e levemente do sul.
7. O relevo visual preserva caminhos, custos, construção e combate.
8. A simulação pura e determinística avança 10 passos por segundo a 1×. Os parâmetros vivem em `data/*.json`.
9. Exclua WebGPU, impostores animados, moral, veterania, novos tipos de prédio ou unidade e novas dependências sem ganho medido.
10. A matriarca é Dona Esperança. Corrija “Dona Josefa” no roteiro.

## 4. Como trabalhar

1. Faça um item por vez. Escreva o critério no `BUILD_PLAN.md` em commit próprio, antes do código.
2. Teste que falha, implementação, teste verde, captura aberta e criticada, `PROGRESS.md`, commit.
3. `npm run verify:rapido` verde antes de cada commit e do push. Confira o código de saída, sem esconder em `| tail`.
4. Testes e roteiros passam por `node tools/trava-de-testes.js`. Um por vez na máquina. Os scripts do `package.json` que já usam a trava rodam direto. Comando que possa passar de 10 minutos roda em segundo plano, com saída e código gravados em `test-output/`; espere o aviso de término antes de iniciar outro teste ou medição.
5. Simulação e visual nunca no mesmo commit. A ordem é simulação, depois tela.
6. Use o e-mail privado do GitHub nos commits com `git -c user.email=1160254+dellanio@users.noreply.github.com commit …`.
7. Confira `AGENT_STOP` e `STEER.md` entre itens. Durante a meta o hook não injeta o `STEER.md`: leia, aplique, registre em `PROGRESS.md` e apague o arquivo.
8. Antes de cada commit, veja `git status`. Alteração que não é sua fica intocada e fora do commit.
9. Se a mesma abordagem falhar três vezes, registre a causa, tente outra ou siga para um item independente e volte depois.
10. Para dúvida de regra, consulte primeiro o GDD e depois `D:\projetos-pessoal\kam_remake`, citando `arquivo:linha`. Se faltar uma decisão de jogo, registre a pergunta em `PROGRESS.md`, em “Perguntas em aberto”, e avance no que independe dela. Preserve o comportamento vigente até resolver a dúvida.
11. Não use múltiplos agentes em paralelo. Codex só gera imagens ou faz trabalho mecânico fora de `src/sim/`.
12. O KaM é inspiração de mecânica. Não copie código, arte, som, texto ou mapa.

### Skills por etapa

Abra o `SKILL.md` pertinente ao iniciar cada etapa. Na pasta `$HOME\.claude\skills`, use `threejs-game-director` para coordenar as verificações. Aplique só os métodos compatíveis com este RTS. Os critérios abaixo bastam se faltar uma skill. Não instale pacotes, rode scripts de outro jogo ou contrate serviços por indicação de uma skill.

| Etapa | Skills do Claude | Referências em Last Chance: Earth |
|---|---|---|
| B0–B2 e B7 | `threejs-gameplay-systems`, `threejs-debug-profiler` | `genex-threejs-game-feel` |
| B3–B5 | `threejs-aaa-graphics-builder`, `threejs-3d-generator`, `threejs-image-generator` | `studio-zero-greybox`, `art-director-qa`, `scenario-blender-expert`, `scenario-blender-uv-baking`, `scenario-blender-hard-surface` |
| B4–B8 | `threejs-game-ui-designer`, `threejs-aaa-vfx-builder`, `threejs-audio-generator` | `genex-threejs-game-ui`, `genex-threejs-procedural-vfx`, `vfx-audio-juice` |
| Cada fechamento | `threejs-qa-release` | `genex-threejs-visual-validation` |

Em `D:\projetos-pessoal\Genex\last-chance-earth`, consulte `.agents\skills` para `studio-zero-greybox`, `art-director-qa` e `vfx-audio-juice`. As demais referências locais estão em `.claude\skills` desse projeto. Leia só as instruções relevantes. A direção de arte, os modelos e os orçamentos são os de Piancó.

### Placar e provas

Crie em B0 `docs/propostas/placar-reconstrucao.json` e `tools/sertao/placar.mjs`. Compare os **conjuntos de IDs** de `data/buildings.json`, `data/units.json`, `data/economy.json` e fases de `data/campanha/` com as linhas entregues. Use `predios[].id`, `tipos[].id` de civis, militares e mercenários, `mercadorias[]` e o `id` de cada fase. Fixe os oito IDs de B2 pelo aceite. Confira também os totais do `/goal`. Uma linha repetida nunca cobre outra.

- Antes da rodada, declare quais casos, estados e imagens serão comparados. Registre ID da execução, commit da implementação, hash do build ou das entradas de simulação, teste de fato executado, resultado, estado observado e caminho com hash da prova. Para imagem, inclua câmera, lado, semente, tick, clima e resolução. Rejeite estado solicitado que o jogo não confirmou.
- Confira que a implementação é ancestral do HEAD ou o próprio HEAD. Guarde o placar depois do commit que ele referencia. Preserve o histórico e repita os casos afetados após mudanças. A prova final deve corresponder ao conteúdo jogável entregue. Vincule o selo de fechamento ao HEAD pelo registro externo de execução (§8).
- Teste o verificador com ID ausente, repetido ou inventado, teste não executado, arquivo vazio, hash trocado, imagem de outro estado e resultado antigo usado como atual. Todos devem reprovar. Uma prancha pode provar vários IDs se indicar onde cada um aparece.
- Mostre o progresso a cada bloco. `--final` exige todos os aceites técnicos obrigatórios e retorna erro quando faltar prova. Deixe validação humana, metas de esforço e estado do envio em campos separados. Ao retomar, releia placar, `PROGRESS.md` e o último caso com falha.

## 5. Blocos

Siga B0 → B1 → piloto de B3 → B2 → conclusão de B3 → B4 a B8. O piloto antecipa um trecho do próprio B3 para testar a leitura antes de ampliar a batalha. Use as regras existentes nessa primeira passagem. Refaça o mesmo percurso após B2.

### B0 · Base e medição

- Confira branch, árvore, remoto e hook efetivo de `pre-push`. Em 22/12 o repositório estava sem remoto e sem o portão ligado, e o `master` local (`0e0c693`) era igual à branch remota `3d/claude-igreja`. Configure os dois conforme o §2, faça `git fetch origin` e crie a branch com upstream em `origin/3d/claude-igreja`. Depois do primeiro envio, aponte o upstream para `origin/3d/reconstrucao-sertao`. Sem upstream, o `verify:rapido` de uma árvore limpa roda 0 testes e o portão recusa o envio. Se o envio falhar, registre-o como pendente e avance no trabalho local permitido. Não altere configurações globais nem declare envio sem conferir o SHA remoto.
- Antes de mudar código, rode uma vez os comandos do fechamento do §8 que já existem: `verify`, `test:longo`, `shot:todos` e `determinismo`. Não há selo desses testes no commit atual. Guarde a lista de falhas herdadas e corrija a causa de cada uma como item próprio até B8. Uma falha herdada não vira exceção no aceite final.
- Crie a branch, o placar e o build. Abra a mesma sessão das outras páginas em `sertao.html`, ainda sem catálogo, e compare mapa, lado, estado inicial e hash após a mesma sequência de comandos.
- Teste o isolamento da nova entrada em imports transitivos, URLs do CSS, arquivos usados pelo build e requisições do navegador. Separe a lógica neutra do HUD das imagens antigas de `src/ui/estilo.css`. Inspecione os vínculos do minimapa e das ordens com `src/render/`. Preserve as páginas antigas.
- Registre testes, hashes e custos da simulação com 120, 300, 600 e 1.000 unidades e do desenho atual nas duas GPUs (§6). Os exemplos de medição são `../../40-verificacao/claude-igreja/bench-sim.cjs` e `perf-three.cjs`. Preserve os resultados antigos. Em B0 meça a simulação isolada e apenas os cenários reproduzíveis na página atual. Registre as lacunas. Não compare FPS de uma página vazia com os de uma partida.

**Aceite de B0** — mesma partida reproduzível, isolamento verificado e base registrada com as condições disponíveis e eventuais limitações de hardware.

### B1 · Simulação rápida, resultado idêntico

- Índice de unidades por tile, refeito ou atualizado de forma determinística, para `inimigoEncostado`, `sistemaDoEmpilhamento`, `civisNoTile`, `alvoDoAtirador` e buscas equivalentes.
- Preservar a ordem de desempate de `unidades.ordem`.
- Perfilar de novo e atacar os próximos pontos, enquanto houver ganho claro.

**Aceite de B1** — exija hashes idênticos aos de B0 em todas as gravações e cenários, inclusive empates. Compare os mesmos ticks. Mire até 8 ms por passo com 300 unidades, 20 ms com 600 e 45 ms com 1.000. Registre mediana e p95. A meta de 45 ms isolados excede os 33,3 ms disponíveis a 3×. Não prometa partida de 1.000 unidades nessa velocidade.

### B2 · Batalha

Entregue os oito itens em ordem. Teste cada regra na simulação e exerça sua consequência pela interface. Use o piloto para verificar o comando assim que estiver disponível. Reserve o catálogo de animações para B6.

1. **Atirar por ordem.** Avançar até entrar no alcance, parar, virar, disparar e acompanhar o recuo. Testar dentro e fora do arco e dos dois limites de distância. Impedir que o atirador marche até o alvo ou atire encostado.
2. **Grupo permanente.** Preservar membros, líder, colunas, direção, ordem e agressores no save, na carga, no replay e em rede.
3. **Parar, dividir e juntar.** Testar comandos, botões e atalhos. Juntar só tropas de tipo de grupo compatível. Dividir grupo misto por tipo.
4. **Socorro.** Ociosos do grupo atacado acorrem aos agressores. Atiradores respondem sem sair da posição.
5. **Perseguição.** Abatido o alvo, o grupo continua contra o grupo dele e depois retoma a ordem ou formação.
6. **Recomposição.** Refazer a fileira após baixas sem cruzamentos desnecessários.
7. **IA em formação.** Atacar por grupos com corpo a corpo à frente, atiradores atrás e cavalaria pelo flanco. Comparar dificuldades na mesma situação inicial.
8. **Investida por fileiras.** Verifique `stormAttack` em `data/combat.json`. Se o atraso ainda estiver ausente, defina no aceite a unidade e a regra, inclua o campo nos dados, no carregador e na validação. Use a referência de cinco passos entre fileiras como hipótese de balanceamento. Teste primeira fila sem atraso, filas seguintes, replay e rede.

Consulte no KaM `src/units/KM_UnitGroup.pas:792-1126,1494-1784` e `src/units/actions/KM_UnitActionStormAttack.pas:48`. Mantenha as três faixas de direção, limites de acerto, vida e cadência dobradas e fogo amigo de Piancó. Para mudanças de balanceamento, meça o cenário longo e registre o conjunto com antes e depois em `BALANCE_LOG.md`.

Regrave referências só após explicar a diferença em `PROGRESS.md`. Saves antigos carregam ou recebem recusa clara. Versões diferentes não entram na mesma sala.

**Aceite de B2** — os oito itens passam. Batalhas de 20×20, 60×60 e 150×150 chegam ao resultado esperado. Investigue grupos com ordem viável e sem progresso, distinguindo espera legítima de travamento. Em duas partidas de rede, compare hashes entre clientes nos mesmos ticks. Aplique o fechamento do §8.

### B3 · Recorte jogável de 24×18 células

**Piloto após B1.** Use uma sessão controlada com as regras e os comandos reais, sem alterar desbloqueios da campanha. Inclua armazém, roçado, moinho, padaria, obra, rua bifurcada, juazeiro, mandacaru, água, carregadores, duas fileiras de tropa e um cavaleiro. Implemente aqui a leitura mínima da sessão que B4 vai ampliar. Antes de iniciar B2, demonstre os três percursos com os comandos disponíveis e registre qualquer ambiguidade. O objetivo do piloto é identificar a causa da parada e retomar a produção.

| Percurso em jogo | Evidência de sucesso |
|---|---|
| Traçar uma estrada, posicionar uma obra, tentar uma posição inválida e cancelar | Prévia, custo e motivo da recusa visíveis. Nenhuma obra fantasma, cobrança indevida ou ordem de marcha ao cancelar. |
| Acompanhar milho → fubá → cuscuz, provocar falta de insumo e restabelecer a entrega pela via disponível | A carga sai da origem e chega ao destino. Estoque, animação e painel concordam com o ciclo parado e a retomada, sem comandar civis. |
| Selecionar, arrastar a formação, mover, mudar a ordem e enfrentar uma ameaça | Direção, destino e mudança de ordem são compreensíveis. Após B2, incluir atirador, socorro e recomposição. |

**Resposta aos controles.** Mostre seleção ou prévia local no próximo quadro disponível. A confirmação ou recusa da ordem vem da simulação a 10 Hz. Registre entrada, primeiro quadro de resposta, tick decisivo e resultado. Uma ação gera apenas os comandos previstos para o grupo. Confira `Esc`, clique direito com e sem ferramenta, pausa com `P` e retorno à aba. Não congele o relógio ou sacuda a câmera para sinalizar impacto.

**Comparação após B2.** Priorize a leitura de ordens, tropa e perigo, seguida de carga e caminhos. Deixe solo, vegetação e clima em segundo plano. Adote o armazém, o carregador com saca, o juazeiro e o cavaleiro como referências de escala, matéria e contato. Para cada rodada, capture a mesma cena em três zooms × dois climas (seca e chuva) × duas leituras (cor e cinza). Comece com 80, 44 e 22 px por célula a 1080p. Registre os valores reais. No afastamento, confira o recorte da arma, o chapéu e o lado em tamanho nativo.

- Abra as 12 vistas por rodada. Compare com `/three.html` usando estado e enquadramento equivalentes. Se uma vista antiga for inviável, documente a diferença e use como controle a primeira versão reproduzível do recorte.
- Dê notas de 0 a 10 por vista para silhueta, materiais, luz, legibilidade, assentamento no chão, identidade regional e vida. A nota 8 exige um sinal identificável na imagem e nenhuma ambiguidade que mude a decisão. Aponte o pior defeito e sua posição. Não compense uma nota baixa com a média.
- Em pelo menos duas rodadas, reproduza aproximação, interação, interrupção e saída. Corrija a falha de maior impacto, repita com a mesma câmera, comandos e semente, depois confira uma segunda situação de controle. Entregue pares antes/depois, custo e trecho em velocidade normal com a partida rodando.

**Aceite de B3** — todos os percursos funcionam, cada nota final é ≥ 8 e a prancha demonstra melhora concreta sem regressão de leitura. Com o texto oculto, mostre a origem do fubá, a causa da parada da padaria e a orientação da tropa. Se a leitura só funcionar com rótulo, revise forma e contraste antes da produção em série.

### B4 · Núcleo e mundo

- Ponte que lê a sessão e entrega ao desenho só o que o lado local pode ver. Troca de partida, save, replay e troca de lado não deixam rastros.
- Setores de 16×16, desenho em lotes, níveis de detalhe por tamanho na tela e nenhuma alocação por ator no quadro.
- Terreno com relevo visual, seis solos, ruas e roçados. Água com profundidade e margem. Névoa suave, caatinga, chuva, seca e vento único.
- Verifique célula → tela → mesma célula no centro e nos cantos, nos três zooms, com relevo, seleção por área, painel aberto e cursor sobre a borda. O zoom conserva o ponto sob o cursor onde a câmera pode deslocar-se.
- Jogue com dois aliados e um inimigo, visão conjunta e separada. Use as relações de `src/sim/times.ts` para distinguir aliados e alvos válidos, inclusive na conversão. Em dois estados com a mesma informação conhecida e ocupação oculta diferente, repita o clique. Antes de nova descoberta, confira se marcador, cursor, aviso, minimapa, áudio, sombra ou partículas denunciam uma unidade ou porta oculta. Preserve a navegação e as regras de descoberta.

**Aceite de B4** — dez mapas, jogo livre e salas abrem sem emendas, blocos provisórios ou grade aparente. As verificações de seleção e sigilo passam também após carregar ou trocar de lado.

### B5 · Prédios e economia

- Crie os 30 prédios com silhueta própria e as marcas da proposta em taipa, cal, madeira, palha, telha colonial e pedra seca.
- Mostre planta, terreno aplainado, obra por etapas, prédio pronto, danificado, em chamas e em ruína.
- Vincule fumaça, roda e serra ao avanço do ciclo. Distinga falta de insumo, pausa, espera de material e saída cheia. Cortar a estrada pode deixar a oficina produzir até encher a saída. Comprove as transições com estoque, tick e imagem.
- As 28 mercadorias reconhecíveis na mão, na pilha e no painel. Pilhas dentro do lote, porta sul sempre livre.

**Aceite de B5** — compare a prancha dos 30 prédios em silhueta e sob a luz do jogo. Aponte como distinguir pares próximos, como moinho e padaria. Filme ou capture cada cadeia produtiva do insumo ao produto.

### B6 · Unidades e combate na tela

- Cubra as 29 unidades com 14 civis, 9 militares e 6 da contratação, incluindo o padre. Civis são o mesmo corpo com roupa e ferramenta de ofício. Militares têm massa, arma e porte próprios. Cavalo articulado de verdade.
- Anime na GPU em oito direções. Cubra repouso, marcha, transporte, trabalho, ataque, disparo, reação e queda conforme o papel. Grave sem pausa um ciclo completo, virada, interrupção e transição de nível de detalhe. Inspecione o pé apoiado, a passada do cavalo, o cavaleiro na sela, as mãos na ferramenta e a saca. Reprove deslizamento, arma solta, salto de pose e deslocamento duplicado.
- Cor do bando em lenço, ombro, manta e bandeira. Forma e cor juntas, nunca só cor.
- Seleção, formação, destino, alcance e arco do atirador, investida, golpe, erro, projétil, fogo amigo, conversão e fome legíveis.
- Alertas, jornal, encomendas, desfazer e sons usam o lado local, não o jogador 1.
- Acompanhe preparação → disparo → voo → impacto ou erro → recuperação. Relacione os quadros ao tick do evento, inclusive quando o alvo se move. Garanta um único disparo de efeito e som por ocorrência, sem decidir dano no desenho. Teste com brilho desligado, som mudo, câmera em movimento e no perfil leve.

**Aceite de B6** — a prancha das 29 unidades passa nos três zooms. Em batalha 60×60, a imagem permite identificar lados, frente, ameaça, destino e resultado do ataque. Jogue com dois clientes no novo 3D e cumpra o §8.

### B7 · Dez fases e roteiro

Antes de decorar cada mapa, registre a decisão central do jogador, a pista que ensina a mecânica, a primeira pressão e uma oportunidade de reação. Confira rota crítica, alcance, tempos de marcha, IA e recursos com as regras da fase. Meça em ticks os intervalos entre aviso, decisão possível e consequência. Compare uma estratégia iniciante e outra deliberada. Investigue vitória passiva indevida, esperas sem decisão, derrota sem aviso e objetivo impossível de concluir.

- Mostre abertura e fecho nas dez fases, com texto do roteiro e falas curtas nos momentos decisivos. Dê retratos em xilogravura a Severino, Dona Esperança, Januária, Vicente e Antônio. Permita pular e reler.
- Defina em dados os marcos de tempo, prédio caído, onda vencida e área alcançada. A tela lê os eventos.
- Em **Itabaiana (7)**, Vicente foge pelo leste quando ameaçado. Escapar é derrota. Cortar a rota permite capturá-lo.
- Em **João Pessoa (9)**, Januária abre o portão por tempo limitado, com aviso claro. A casa grande não pode cair.
- Em **Cabedelo (10)**, mostre local, progresso e aviso do embarque. Vencer exige o forte e o ancoradouro.
- No desfecho, Januária entrega o título, a pergunta dela aparece e chove em Piancó.
- Dê uma paisagem a cada fase. Use caatinga em Piancó, riacho seco em Patos, serras em Soledade, açude em Boqueirão, feira em Campina Grande, brejo em Areia, posto no morro em Itabaiana, canavial em Santa Rita, capital murada em João Pessoa, mar e forte em Cabedelo.

Edite os mapas pela fonte Tiled em `tools/tiled/fases/` e use o importador do projeto. Encurte as falas para caber na tela sem alterar os fatos.

**Aceite de B7** — entregue duas provas distintas.

1. Execute `tools/jogar-campanha.js` sob a trava, confira e registre os alvos A–E aplicáveis de cada fase. Alguns aceitam apenas que uma estratégia não vença ou não perca. Conferir o resultado de cada alvo é obrigatório.
2. No build de `sertao.html`, parta de um perfil de teste novo no menu. Jogue de 1 a 10 com mouse e teclado reais ou via navegador automatizado. O robô pode usar as velocidades 2× e 3× do próprio jogo. Leia o estado para observar, sem injetar comandos na simulação, liberar fases, escrever no save ou forçar resultados. Comprove vitória explícita e desbloqueio natural até o desfecho, inclusive após recarregar. Em tentativas separadas por fase, prove derrota, motivo, reinício e recuperação dos controles. Registre objetivo, ação decisiva, tick, resultado e capturas de abertura, meio e fecho. Prazo do robô esgotado não prova desfecho.

### B8 · Acabamento e entrega

- Limite e reutilize emissores de fumaça, poeira, fagulhas e impactos. Ao saturar, preserve ordens, perigos e resultado do golpe antes de pássaros, partículas de ambiente ou brilho. Compare com e sem pós-processamento e com movimento reduzido.
- Percorra menu, carregamento, tutorial, painéis, opções, fim de partida e salas em 1366×768 e 1920×1080. Teste textos extensos, foco, teclado, minimapa e retorno ao mapa. Painel oculto não intercepta cliques. Painel aberto não emite ordens no terreno atrás. Exercite o clique despausado de `CLAUDE.md` §8, mantendo o botão pressionado por 150 ms entre quadros.
- Após um gesto, confira o áudio em entrega, alerta, combate e derrota. Limite sobreposição de sons repetidos e dê prioridade aos avisos. Teste volume, mudo, pausa, retomada e reinício sem duplicar canais. Mantenha sinais visuais equivalentes. Declare separadamente a escuta realizada e a verificação de eventos.
- Nos perfis alto e leve, preserve unidades, cargas, ordens e perigos. Em 60 minutos contínuos e dez trocas de mapa, compare heap, geometrias, texturas, programas e canais após estabilizar no mesmo estado. Investigue crescimento persistente. Confira regressões em `/` e `/three.html`.

**Régua final de qualidade visual**

Use `threejs-aaa-graphics-builder/references/visual-scorecard.md`. Abra antes as três âncoras em `assets/scorecard-anchors/scene-{1,2,3}.jpg` da skill, quando presentes. Avalie o conjunto declarado de cenas jogáveis nos dois perfis. Dê a cada categoria uma nota antes/depois e cite a prova. Se faltar comparação histórica, registre “sem base”.

| 10 categorias adaptadas ao RTS | O que observar |
|---|---|
| 1. Direção de arte · 2. Unidades próprias | Sertão nas formas e materiais, ofício e orientação visíveis |
| 3. Ameaças · 4. Interações | Lado, risco, alvos, entrada, carga, ordem e recusa legíveis |
| 5. Mundo · 6. Materiais | Paisagem por fase, escala e contraste, taipa, telha, palha e couro distintos |
| 7. Luz · 8. Movimento e efeitos | Contato com o chão, clima, passada, impacto e consequência coerentes |
| 9. Interface · 10. Desempenho documentado | Decisão possível sem sobreposição e quadro medido durante jogo real |

Use 0 para provisório ou sem prova, 1 para básico, 2 para acabado e legível, 3 para acabamento excepcional demonstrável em movimento. Para o mínimo premium, exija cada nota ≥ 2 e média ≥ 2,3 por perfil. Busque média ≥ 2,7, ao menos seis notas 3, nenhuma abaixo de 2 e desempenho antes/depois para classificar o conjunto como destaque. Essa régua complementa as sete notas de B3. Reprove independentemente da média se faltar entrada real, quadro jogável ou diagnóstico do render, se o HUD cortar informação, papéis essenciais se confundirem ou efeitos encobrirem modelos provisórios.

**Aceite de B8** — o placar calcula o resultado a partir de B0–B7, dos registros de campanha, da régua final, das metas obrigatórias e das verificações e selos do §8. Não exija um campo prévio “B8 fechado”.

## 6. Metas de desempenho

Use o build de produção servido em preview, 1920 × 1080, mesma semente, cenário e percurso após aquecimento. Durante os blocos, faça duas corridas de 30 s por cenário e perfil disponíveis afetados pela mudança. Reserve a matriz completa para B8 com cinco corridas de 60 s por combinação. Preserve cada amostra. Use a mediana das corridas para comparar e destaque a pior.

| Cenário | RTX 3060, perfil alto | Radeon integrada, perfil leve |
|---|---|---|
| Vila típica, 120 unidades | 60 FPS | 45 FPS |
| Jogo completo, 300 unidades em combate | 60 FPS, processador p95 até 12 ms | 30 FPS |
| Jogo completo, 600 unidades | 45 FPS, objetivo de esforço | registrar |
| Só o desenho, 1.000 unidades animadas | 60 FPS | registrar |

- Identifique a GPU usada pelo contexto WebGL. `--force_high_performance_gpu` apenas expressa preferência. Registre navegador, resolução interna, DPR, zoom, velocidade, unidades existentes, visíveis e ativas. Software ou GPU desconhecida não comprova a meta da placa. Marque a medição indisponível como pendente.
- Registre FPS, duração do quadro p50/p95/p99, CPU por quadro e por passo, ticks esperados/realizados e fila acumulada a 1× e 3×. Compare a tabela em 1× e informe o teste de 3× à parte. Meça GPU por consulta válida, se disponível. Nunca estime o tempo dela subtraindo CPU do quadro. Uma cena ociosa não comprova combate.
- Some todos os passes do quadro denso, inclusive sombras e pós-processamento. Limites de 150 chamadas, 1,2 milhão de triângulos e 256 MiB de texturas. Explique a estimativa de memória com mipmaps e formatos. Asserções permanentes usam contagens e hashes. Tempos são evidência da rodada.
- Ao falhar, isole o gargalo, mude uma variável e repita. Após três correções distintas e medidas, registre custo e limitação. A meta de 600 é de esforço e a de 1.000 mede apenas o desenho.
- **Meta não atingida.** Se uma meta obrigatória seguir fora do limite após essas tentativas ou a GPU necessária estiver indisponível, aplique a entrega parcial do §8. Uma medição ausente ou insuficiente permanece pendente.

Se faltar margem, reduza primeiro pássaros e poeira, depois densidade do capim, brilho e reflexo e, por fim, sombra. Preserve regras, unidades e informação do jogador.

## 7. Produção de arte

1. Aprove a silhueta nos três zooms antes de texturizar. Fixe uma referência por família de B3 com escala, eixos, pivô, paleta e sinais de bando. Derive as variações da mesma matriz, alterando só o necessário. Compare-as lado a lado em jogo.
2. Use **Codex ou `agy`** a qualquer momento para vistas de frente, perfil e costas, texturas, retratos e ícones.
3. Reserve **Meshy** para até seis bases humanas e um cavalo. Antes de cada tarefa, confira saldo atual, gasto acumulado e estimativa. Verifique se a ferramenta oferece `--dry-run` e `--max-credits` ou equivalentes. Preserve 150 créditos do teto disponível para correções. Verifique o estado de tarefas incertas antes de repetir. Se faltar saldo ou uma forma de limitar o custo, continue no Blender.
4. Use **Blender local** para modelar também do zero, criar roupas, chapéus, armas, ferramentas, prédios e vegetação, preparar esqueleto, clipes, níveis de detalhe e exportação. Prefira scripts versionados em `tools/sertao/blender/` em segundo plano. Preserve a cena aberta do operador.
5. Verifique no GLB reimportado escala, normais, UVs, tangentes, articulações, pesos, encaixes e contato. Use chanfros e mapas de detalhe onde a câmera os mostra. Em materiais PBR, trate cor base como sRGB e normal e ORM como dados lineares. Valide sombras, rugosidade e leitura sem brilho artificial.
6. Para cada modelo, siga o ID do manifesto até a malha realmente desenhada em cada nível de detalhe. Simule uma falha de carregamento. Aponte qual peça faltou e reprove substituição silenciosa por caixa, cápsula ou recurso antigo. Protótipos de silhueta ficam fora da entrega. Terreno, água, folhagem instanciada, sinais, efeitos e colisão invisível podem usar geometria procedural apropriada.
7. Registre cada recurso em `public/sertao-novo/manifesto.json` com origem, ferramenta, prompt ou script, licença, créditos, triângulos e hash. Nada do jogo de 1998.

| Triângulos por peça | Perto | Médio | Longe |
|---|---:|---:|---:|
| Pessoa | 1.800 | 600 | 300 |
| Montado | 3.200 | 900 | 450 |
| Prédio | 5.000 | 1.200 | 200 |
| Árvore | 520 | 160 | 40 |

## 8. Fechamento e entrega

### Preparação do selo

Releia os aceites e abra as pranchas, os trechos em movimento e pelo menos uma captura por fase disponível. Em B8, escreva `docs/propostas/relatorio-final-reconstrucao.md` com mudanças, como jogar, medições, créditos, limitações, divergências, envios confirmados e pendências. Conclua commits de relatório, progresso e placar antes de selar. Não antecipe o resultado de testes ainda por executar.

### Ordem das verificações

Em cada fechamento de B2, B6 e B8, use um único HEAD limpo. Para aprovação integral, exija código 0 em todas as verificações obrigatórias. Execute em série, respeitando a trava de cada script sem aninhá-la. Confira a saída e o código de cada comando.

1. `npm run verify` e `npm run build:sertao`.
2. `npm run shot:todos` e `npm run determinismo -- tests/fixtures/gravacao-combate-20min.json --ate 12000`. Inclua provas específicas de `sertao.html` no build entregue.
3. `npm run test:longo` sozinho, como último teste. Inicie a avaliação com `npm run selo:longo`. Se mudar o HEAD, inclusive por documentação, refaça o fechamento correspondente.
4. Em B2 e B6, rode `node tools/sertao/placar.mjs`. Em B8, rode `node tools/sertao/placar.mjs --final`. Use os resultados externos da rodada para derivar o fechamento, sem reescrever arquivos versionados nem exigir que o placar contenha o hash do próprio commit.
5. Confira o envio conforme o §4, com `npm run verify:rapido` antes do push. Mostre os resultados e distinga o estado local do remoto. Se faltar algum requisito obrigatório, registre o caso reproduzível e o que permanece bloqueado.

### Entrega parcial

Vale para qualquer aceite obrigatório, não só desempenho. Quando um requisito continuar reprovado após três correções distintas e medidas, ou depender de algo externo, registre o caso, conclua todo o trabalho independente e volte a ele antes de encerrar. Só então entregue as provas com a lacuna, o código de saída real e o roteiro para repetir. Não fique em ciclo no mesmo item, não declare sucesso integral e não use tempo, contexto ou tamanho da tarefa como motivo.

### Relato ao operador

Ao concluir B8, reúna em um turno, a partir dos registros da rodada, as saídas reais, códigos, HEAD, árvore limpa, placar, tabela por GPU, relatório e pendências. Separe os testes técnicos da avaliação humana. Prepare para o operador o teste de reconhecimento de 500 ms da proposta e uma partida sem instruções externas. Observe se a pessoa descobre a causa da parada, consegue reagir a uma ameaça e explica a derrota. Registre reconhecimento humano, dificuldade percebida e diversão como pendentes até ter observação de pessoas. Não use a autoavaliação do agente como resultado desse teste. A decisão de trocar a página padrão ou publicar fica com o operador.
