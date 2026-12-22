# Prompt de execução: reconstrução de Piancó, Ferro e Mandacaru

## Como iniciar

Abra uma sessão em `D:\projetos\fabrica\pianco-3d-spike\.mig\claude-igreja`, em modo automático, sem outra sessão alterando a pasta. Cole:

```text
/goal Execute integralmente docs/propostas/prompt-goal-reconstrucao-pianco.md, relendo-o no início e após cada compactação do contexto. A meta só está cumprida quando, no mesmo turno e com a árvore git limpa, a conversa mostrar a saída real de: (1) `node tools/sertao/placar.mjs --final` com código 0, os blocos B0 a B8 fechados, 30/30 prédios, 29/29 unidades, 28/28 mercadorias, 8/8 itens de batalha e 10/10 fases, cada linha com commit e evidência existentes; (2) `npm run verify`, `npm run test:longo` e `npm run build:sertao` com código 0; (3) a tabela de desempenho medida na RTX 3060, comparada às metas; (4) o relatório final com pendências, créditos Meshy gastos e o que depende do operador. Meta de desempenho não atingida só é aceita com três tentativas medidas e registradas. Não vale reduzir catálogo, pular teste, afrouxar critério ou trocar evidência por afirmação. Se existir AGENT_STOP na raiz, pare: a meta termina por ordem do operador.
```

Para corrigir o rumo sem parar, crie `STEER.md` na raiz com a orientação. Para parar, crie `AGENT_STOP`.

---

## 1. Missão

Reconstrua Piancó como um RTS 3D completo em Three.js: mundo, prédios, unidades, batalha, dez fases e roteiro. O resultado deve ser um jogo que se joga do menu ao desfecho em Cabedelo.

Trabalhe de forma autônoma, bloco a bloco. Não pare para pedir aprovação de arte ou de fase. Rode o jogo, abra as capturas, critique o que vê e refaça o que estiver fraco.

**Leia antes de começar:** `CLAUDE.md`, `docs/GDD.md`, `pianco-campanha-10-missoes.md`, `docs/varredura-kam.md`, a [revisão crítica](2026-12-22-revisao-critica.md) e a [proposta técnica](2026-12-22-reconstrucao-visual-three.md). Do `PROGRESS.md`, leia os contratos vigentes e o fim. Em conflito, vale esta ordem: este prompt, `CLAUDE.md`, GDD, revisão crítica, proposta.

## 2. O que o operador autoriza ao rodar este prompt

- Implementar todos os blocos, inclusive a Fase 0 da proposta, sem nova aprovação.
- Alterar `src/sim/` para desempenho, batalha e campanha, sempre em commits separados do visual.
- Gerar imagens com Codex ou `agy`, modelos com Meshy e qualquer peça com o Blender local.
- Gastar **até 1.000 créditos do Meshy, limitado ao saldo existente** (755 em 22/12/2026). Nunca comprar créditos, trocar de conta ou fazer login.
- Criar a branch `reconstrucao-sertao` a partir de `master`, fazer commits locais e enviá-la ao GitHub (`dellanio/cangaco-game`, branch `3d/reconstrucao-sertao`) no fim de cada bloco.
- Atualizar o GDD onde ele contradiz as decisões abaixo, em commit próprio.
- Fazer, como primeiro commit da branch, os documentos que já estavam pendentes na pasta: `PROGRESS.md` e os quatro arquivos de 22/12/2026 em `docs/propostas/`. Leia o diff antes; qualquer outra alteração pendente não é sua.

**Exceções a regras do projeto, válidas só neste trabalho:**

- `CLAUDE.md` §4: o novo desenho pode animar multidões na placa de vídeo e clicar sobre o relevo visual, desde que devolva a mesma célula lógica.
- `CLAUDE.md` §9: a geração de arte 3D está autorizada. Siga a direção das skills `pianco-*`; as regras de sprites 2D não se aplicam a modelos 3D.
- `CLAUDE.md` §13: `verify` e `test:longo` completos podem rodar no fechamento de B2, B6 e B8.

**Continua proibido:** editar `CLAUDE.md` ou `.claude/`; `git push --force`; usar `--no-verify`, `skip` ou `eslint-disable` para passar; tocar em `95-migracao-threejs`, `.mig/aj-orb-int`, `.verif` ou na cadeia Hermes; usar as portas 5199, 5201 e 5334 a 5344; encerrar programa que você não iniciou; escrever no clone do KaM; publicar o jogo; expor credenciais ou e-mail pessoal.

## 3. Decisões fechadas

Não reabra estas escolhas.

1. **Lugar e época:** sertão paraibano, referência material por volta de 1930. Bandos fictícios, nenhuma pessoa ou episódio real, nada de medieval europeu.
2. **Identidade preservada:** nomes de `data/theme-sertao.json`; bandos em `#D64B3F`, `#3F72D6`, `#3FA14A` e `#D6B43F`; interface de cordel com moldura de madeira, painel lateral e brasão; chapéu de palha para civis e de couro de aba virada para militares.
3. **Visual novo:** malhas, materiais, shaders, terreno, água, luz, câmera e efeitos nascem do zero. Não reaproveite GLB, textura ou shader de `src/three/`, `public/meshy/` ou `assets/sprites/`. A lógica da interface em `src/ui/` é reaproveitada; seu acabamento pode ser refinado.
4. **Página nova:** `sertao.html`, código em `src/three/sertao/`, arte em `public/sertao-novo/`, build próprio `npm run build:sertao`. `/` e `/three.html` continuam funcionando, sem troca do padrão.
5. **Câmera:** ortográfica, norte para cima, sem rotação livre, inclinação inicial de 52°, zoom no cursor.
6. **Luz:** única, de cima e levemente do sul.
7. **Relevo só visual:** não muda caminho, custo, construção ou combate.
8. **Simulação:** pura, determinística, 10 passos por segundo, números em `data/*.json`.
9. **Fora do escopo:** WebGPU, impostores animados, moral, veterania, novos tipos de prédio ou unidade, novas dependências sem ganho medido.
10. **Matriarca:** Dona Esperança. "Dona Josefa" no roteiro é erro.

## 4. Como trabalhar

1. Faça um item por vez. Escreva o critério no `BUILD_PLAN.md` em commit próprio, antes do código.
2. Teste que falha, implementação, teste verde, captura aberta e criticada, `PROGRESS.md`, commit.
3. `npm run verify:rapido` verde antes de cada commit e do push. Confira o código de saída, sem esconder em `| tail`.
4. Testes e roteiros passam por `node tools/trava-de-testes.js`. Um por vez na máquina.
5. Simulação e visual nunca no mesmo commit. A ordem é simulação, depois tela.
6. Use o e-mail privado do GitHub nos commits, ou o push será recusado: `git -c user.email=1160254+dellanio@users.noreply.github.com commit …`.
7. Confira `AGENT_STOP` e `STEER.md` entre itens.
8. Antes de cada commit, veja `git status`. Alteração que não é sua fica intocada e fora do commit.
9. Se a mesma abordagem falhar três vezes, registre a causa, tente outra ou siga para um item independente e volte depois.
10. Dúvida de regra sem resposta no GDD: consulte o KaM em `D:\projetos-pessoal\kam_remake`, citando `arquivo:linha`. Persistindo, escolha a opção mais conservadora e registre em "Perguntas em aberto". Isso não interrompe a meta.
11. Não use múltiplos agentes em paralelo. Codex só gera imagens ou faz trabalho mecânico fora de `src/sim/`.
12. O KaM é inspiração de mecânica. Não copie código, arte, som, texto ou mapa.

### Placar

Em B0, crie `docs/propostas/placar-reconstrucao.json` e `tools/sertao/placar.mjs`. O programa **deriva os totais de `data/*.json`** e confere, para cada linha, se o commit existe, se o teste citado existe e se a evidência existe e não está vazia. Sem `--final`, mostra o progresso; com `--final`, sai diferente de 0 se faltar algo. Teste o próprio programa com uma linha falsa, que deve ser reprovada.

Mostre o placar ao fechar cada bloco. Depois de uma compactação, ele e o fim do `PROGRESS.md` dizem onde continuar.

## 5. Blocos

### B0 · Base e medição

- Registrar o ponto de partida: testes, simulação com 120, 300, 600 e 1.000 unidades, e FPS na RTX 3060 e na Radeon integrada. Use `40-verificacao/claude-igreja/bench-sim.cjs` e `perf-three.cjs` como modelo, sem sobrescrever os resultados existentes. O argumento `--force_high_performance_gpu` seleciona a RTX.
- Criar a branch, o placar, a página vazia, o build e o teste que impede importar o visual antigo.

**Fecha quando:** `sertao.html` abre a mesma partida das outras páginas, e os números estão registrados.

### B1 · Simulação rápida, resultado idêntico

- Índice de unidades por tile, refeito ou atualizado de forma determinística, para `inimigoEncostado`, `sistemaDoEmpilhamento`, `civisNoTile`, `alvoDoAtirador` e buscas equivalentes.
- Preservar a ordem de desempate de `unidades.ordem`.
- Perfilar de novo e atacar os próximos pontos, enquanto houver ganho claro.

**Fecha quando:** os hashes de todas as gravações e dos cenários de B0 são idênticos aos anteriores. **Metas:** até 8 ms por passo com 300 unidades, 20 ms com 600 e 45 ms com 1.000.

### B2 · Batalha

Entregar nesta ordem, com testes e com efeito visível no jogo:

1. **Atirador obedece à ordem de atacar:** avança até o alcance, para, vira e atira; se o alvo recua, acompanha; encostado, respeita o alcance mínimo. Hoje ele marcha até o tile do inimigo.
2. **Grupo permanente** no estado: membros, líder, colunas, direção, ordem e agressores. Salva, carrega, repete em replay e funciona em rede.
3. **Parar, dividir e juntar:** comandos, botões e atalhos. Só junta tropas do mesmo tipo de grupo; dividir um grupo misto separa por tipo.
4. **Socorro:** ociosos do grupo atacado vão até os agressores; atiradores respondem sem sair da posição.
5. **Perseguição:** abatido o alvo, o grupo continua contra o grupo dele e depois retoma a ordem ou a formação.
6. **Recomposição:** a fileira se refaz após baixas, sem cruzar soldados à toa.
7. **IA em formação:** ataca por grupos, corpo a corpo à frente, atiradores atrás e cavalaria pelo flanco. Respeita os níveis de dificuldade.
8. **Investida por fileiras:** com o atraso em `data/combat.json`.

Referência: `src/units/KM_UnitGroup.pas:792-1126, 1494-1784` e `src/units/actions/KM_UnitActionStormAttack.pas`. Mantenha as decisões de `data/combat.json`: três faixas de direção, limites de acerto, vida e cadência dobradas, fogo amigo. Não mude números de balanceamento sem medir o cenário longo; mudanças vão juntas, com antes e depois em `BALANCE_LOG.md`.

As gravações de referência podem mudar aqui. Regrave só depois de explicar a causa no `PROGRESS.md`. Saves antigos carregam ou recebem recusa clara; versões diferentes não entram na mesma sala.

**Fecha quando:** os oito itens passam; batalhas de 20×20, 60×60 e 150×150 terminam sem tropa travada; duas partidas em rede mantêm hashes iguais; `verify`, `test:longo` e o determinismo entre navegadores estão verdes.

### B3 · Recorte visual, o padrão de qualidade

Uma cena jogável de 24×18 células: armazém, roçado, moinho, padaria, uma obra, rua com bifurcação, juazeiro, mandacaru, água, carregadores, duas fileiras de tropa e um cavaleiro.

- Definir materiais, luz, proporções, contorno e níveis de detalhe.
- Capturar em três zooms, na chuva e na seca, em cores e em tons de cinza.
- Dar notas de 0 a 10 para silhueta, materiais, luz, legibilidade, assentamento no chão, identidade regional e vida. Escreva o defeito mais visível de cada captura. Refaça até todas terem pelo menos 8, em no mínimo duas rodadas de crítica.
- Gerar uma prancha lado a lado com `/three.html`. O novo deve ser claramente melhor; se não for, continue.

**Fecha quando:** sem texto na tela, dá para apontar de onde veio o fubá, por que a padaria está parada e para onde a tropa olha.

### B4 · Núcleo e mundo

- Ponte que lê a sessão e entrega ao desenho só o que o lado local pode ver. Troca de partida, save, replay e troca de lado não deixam rastros.
- Setores de 16×16, desenho em lotes, níveis de detalhe por tamanho na tela e nenhuma alocação por ator no quadro.
- Terreno com relevo visual, seis solos, ruas e roçados; água com profundidade e margem; névoa suave sem revelar o oculto; caatinga, chuva, seca e vento único.
- Seleção: tela → célula → tela idêntica no centro e nos cantos, nos três zooms.

**Fecha quando:** os dez mapas da campanha, o jogo livre e as salas abrem sem emenda, bloco provisório ou grade aparente, e o inimigo oculto não aparece em sombra, efeito, minimapa ou clique.

### B5 · Prédios e economia

- Os 30 prédios, com silhueta própria e as marcas do catálogo da proposta: taipa, cal, madeira, palha, telha colonial e pedra seca.
- Estados: planta, terreno aplainado, obra por etapas, pronto, danificado, em chamas e ruína.
- Produção honesta: fumaça, roda e serra só quando o ciclo avança; parado, sem insumo e pausado têm aparência diferente.
- As 28 mercadorias reconhecíveis na mão, na pilha e no painel. Pilhas dentro do lote, porta sul sempre livre.

**Fecha quando:** a prancha dos 30 prédios passa na crítica de silhueta, e cada cadeia produtiva é filmada ou capturada do insumo ao produto.

### B6 · Unidades e combate na tela

- As 29 unidades: 14 civis, 9 militares e 6 da contratação, incluindo o padre. Civis são o mesmo corpo com roupa e ferramenta de ofício. Militares têm massa, arma e porte próprios. Cavalo articulado de verdade.
- Animação na placa: parado, andar, carregar, trabalhar, atacar, atirar, ser atingido e cair. Oito direções, pés sem deslizar.
- Cor do bando em lenço, ombro, manta e bandeira. Forma e cor juntas, nunca só cor.
- Seleção, formação, destino, alcance e arco do atirador, investida, golpe, erro, projétil, fogo amigo, conversão e fome legíveis.
- Alertas, jornal, encomendas, desfazer e sons usam o lado local, não o jogador 1.

**Fecha quando:** a prancha das 29 unidades passa nos três zooms; uma batalha 60×60 é entendida só pela imagem; o multiplayer funciona no novo 3D com dois jogadores.

### B7 · Dez fases e roteiro

Para cada fase, em ordem: revisar mapa, começo, ritmo, objetivo e IA; dar uma paisagem própria; escrever e exibir a história; jogar até o fim.

- **Abertura e fecho** nas dez, com texto do roteiro. Falas curtas durante a partida quando algo importante acontece. Personagens com retrato em xilogravura: Severino, Dona Esperança, Januária, Vicente e Antônio. Sempre dá para pular e reler.
- **Marcos na simulação**, definidos em dados: tempo, prédio caído, onda vencida, área alcançada. A tela lê os eventos.
- **Itabaiana (7):** Vicente foge pelo leste quando ameaçado. Escapar é derrota; cortar a rota permite capturá-lo.
- **João Pessoa (9):** Januária abre o portão por tempo limitado, com aviso claro. A casa grande não pode cair.
- **Cabedelo (10):** o embarque tem lugar, progresso e aviso visíveis. Vencer exige o forte e o ancoradouro.
- **Desfecho:** Januária entrega o título, a pergunta dela aparece e chove em Piancó.
- **Paisagens:** caatinga em Piancó, riacho seco em Patos, serras em Soledade, açude em Boqueirão, feira em Campina Grande, brejo em Areia, posto no morro em Itabaiana, canavial em Santa Rita, capital murada em João Pessoa, mar e forte em Cabedelo.

Mapas são editados pela fonte Tiled do projeto. O texto pode ser cortado para caber na tela, sem mudar os fatos do roteiro.

**Fecha quando:** `tools/jogar-campanha.js` cumpre os alvos nas dez; cada fase tem vitória e derrota provadas; capturas de abertura, meio de jogo e fecho; a campanha avança da 1 à 10 e o progresso sobrevive ao recarregar.

### B8 · Acabamento e entrega

- Fumaça, poeira, fagulhas, impacto, pássaros, brilho discreto e suavização. Cada efeito justifica seu custo.
- Menu, carregamento, painéis, tutorial, opções, som, fim de partida e salas conferidos na página nova.
- Perfis de qualidade alto e leve. Nenhum esconde unidade, carga, comando ou perigo.
- Partida contínua de 60 minutos e dez trocas de mapa sem crescimento contínuo de memória.
- Regressão de `/` e `/three.html`.

**Fecha quando:** as condições do `/goal` são atendidas e o jogo foi percorrido do menu ao desfecho.

## 6. Metas de desempenho

Medir em 1920 × 1080, partida real, após aquecimento. Durante os blocos, duas corridas de 30 s; em B8, cinco de 60 s.

| Cenário | RTX 3060 | Radeon integrada, perfil leve |
|---|---|---|
| Vila típica, até 120 unidades | 60 FPS | 45 FPS |
| Jogo completo, 300 unidades em combate | 60 FPS, processador p95 até 12 ms | 30 FPS |
| Jogo completo, 600 unidades | 45 FPS, objetivo de esforço | registrar |
| Só o desenho, 1.000 unidades animadas | 60 FPS | registrar |

Limites do quadro denso: 150 chamadas, 1,2 milhão de triângulos e 256 MiB de texturas. Tempo de relógio é evidência, nunca asserção de teste; chamadas, triângulos e hashes podem ser testados.

Quando faltar margem, reduza nesta ordem: pássaros e poeira, densidade do capim, brilho e reflexo, sombra. Nunca regras, unidades ou informação do jogador.

## 7. Produção de arte

1. **Silhueta primeiro:** aprovar a forma simples nos três zooms antes de texturizar.
2. **Meshy para poucos corpos:** até seis bases humanas e um cavalo. Consulte o saldo e use a estimativa antes de cada criação (`--dry-run`, `--max-credits`). Reserve 150 créditos para correções. Não repita uma tarefa de resultado incerto antes de consultar seu estado.
3. **Blender para o resto:** roupas, chapéus, armas, ferramentas, prédios, vegetação, esqueleto, clipes, níveis de detalhe e exportação. Prefira execução em segundo plano por script versionado em `tools/sertao/blender/`. Não altere uma cena aberta pelo operador.
4. **Codex ou `agy`:** referências de frente, perfil e costas, texturas, retratos e ícones.
5. **Se os créditos acabarem,** continue no Blender. Falta de crédito não encerra a meta.
6. Orçamento por peça, perto/médio/longe: pessoa 1.800/600/300 triângulos; montado 3.200/900/450; prédio 5.000/1.200/200; árvore 520/160/40.
7. Todo arquivo entra em `public/sertao-novo/manifesto.json` com origem, ferramenta, prompt ou script, licença, créditos, triângulos e hash. Nada do jogo de 1998.

## 8. Fim

Antes de declarar a meta cumprida:

1. Releia este documento e confira cada bloco contra o jogo rodando, não contra a memória.
2. Abra as pranchas finais e pelo menos uma captura de cada fase.
3. Rode as verificações finais e mostre as saídas.
4. Escreva `docs/propostas/relatorio-final-reconstrucao.md`: o que mudou, como jogar, medições, créditos, diferenças em relação ao plano e o que depende do operador.
5. Liste para o operador: jogar a campanha, teste de reconhecimento com pessoas, trocar ou não a página padrão, publicar ou não.

Diga com clareza o que não foi verificado. Uma lacuna declarada vale mais que um "pronto" falso.
