# Pendências da reconstrução 3D: passagem para o ChatGPT

Escrito em 29/12/2026, no fim da sessão da nuvem, sobre o commit `81e1f026`. Ramo: **`3d/reconstrucao-sertao`** (nada disto está na `main`).
O pedido que rege a obra é `docs/propostas/prompt-goal-reconstrucao-pianco.md` (blocos B0 a B8). O jogo é a página `sertao.html`.

> **Atualização, no mesmo dia.** Este texto foi escrito sobre o `81e1f026`. Depois entraram 19 commits que estavam só no computador do operador, com autorização dele: tropa no minimapa, menu que diz o que está aberto,
> botão do Jornal, acabamento da mesa, golpes e impactos por arma, cor do bando no pano e o chão sorteado a partir da origem do mundo. Leia o fim do `PROGRESS.md`. As contagens da seção 2 são de antes disso: rode `node tools/sertao/placar.mjs`.
> Refaça as fotos da HUD antes de comparar. O `verify:rapido` não roda a suíte do mundo deslocado: mudança em `src/three/sertao/mundo` pede também `npm run test:transladado`.
> As três texturas do Passo 2 não estão na pasta de trabalho do operador; se faltarem, anote e siga.

## 1. Antes de mexer

1. Leia `AGENTS.md`, `CLAUDE.md` inteiro, este arquivo e o fim do `PROGRESS.md`. `docs/HANDOFF.md` é de outubro e não conta a reconstrução.
2. `git switch 3d/reconstrucao-sertao`, `git pull --ff-only`, `npm ci`, `npm run hooks:instalar`. `git status --short` tem de sair vazio. Se houver mudança de outra sessão, não toque nela: pergunte.
3. Confira se há `AGENT_STOP` ou `STEER.md` na raiz (`CLAUDE.md` §14).
4. `node tools/sertao/placar.mjs` mostra o estado real; `--final` lista cada falta com o motivo. O placar vale mais que este texto.

### Regras do operador que continuam valendo
- Português do Brasil. Sigla sempre com o nome ao lado.
- Aceite no `BUILD_PLAN.md`, em commit próprio, antes do código. Commits pequenos, enviados em avanço direto para este ramo. Sem pull request, a menos que ele peça.
- `npm run verify:rapido` verde a cada commit e antes de todo push. Nada de `--no-verify`, `push --force`, `skip`, `eslint-disable`, limite aumentado ou aceite afrouxado.
- Uma corrida de teste por vez: teste avulso passa por `node tools/trava-de-testes.js`.
- Não gaste créditos nem use o Meshy sem pedir. É a ordem mais recente e vale sobre a autorização antiga do pedido.
- Não publique o jogo. Não mexa em `.claude/`, no `CLAUDE.md` nem em `test-results.json`. Credencial e e-mail pessoal ficam fora de arquivos e logs.
- `/` e `/three.html` não podem mudar de aparência. `src/ui/` é compartilhado com elas: ali, só parâmetro opcional.
- Figura humana na tela é sempre alguém do jogo, nunca enfeite (decisão de 28/12).
- Medida de RTX e de Radeon só vale no computador do operador. O fechamento do B8 também é lá.

## 2. O estado, em números

| Situação da prova | Casos |
|---|---:|
| Vale | 15 |
| Venceu: passou antes, mas o código ou os dados mudaram depois | 48 |
| Reprovada | 1 |
| Nunca rodou | 1 |
| **Total** | **65** |

Por isso o placar mostra 0 de 10 fases e 10 de 53 aceites. Não quer dizer que o jogo não foi feito: quer dizer que a prova não é da versão atual. Falta também o registro do fechamento.

**Valem hoje:** `b0-base-registrada`, `b0-verificador`, `b1-antes-e-depois`, `b2-fechamento-rodado`, `b5-pele-no-build`, `b6-fechamento-rodado`, `b7-alvos-sem-tela`, `b7-regras-novas`, `b7-campanha-sem-tela`, `b7-roteiro-na-tela`,
`b7-paisagens-no-build`, `b8-som-da-partida`, `b8-manifesto`, `b8-hud`, `b8-desempenho-3x`.

## 3. O que falta fazer, na ordem recomendada

Faça todo o trabalho visual antes das provas de tela. Qualquer mudança em `src/three/sertao`, `src/ui` ou `public/sertao-novo` derruba essas provas, e refazê-las custa cerca de 13 horas de máquina.

### Passo 1 — Provas que não dependem do visual (cerca de 5 minutos)
Continuam valendo durante a revisão, se `src/sim` e `data` não mudarem:
```bash
node tools/sertao/registrar.mjs b1-busca-igual-a-varredura b2-batalhas-ate-o-fim b2-rede-com-ordens-da-batalha b2-save-e-versao b2-atirar-por-ordem b2-grupo-permanente b2-socorro b2-perseguicao b2-recomposicao b2-ia-em-formacao b2-investida-por-fileiras b5-golpe-na-obra
```

### Passo 2 — Páginas antigas: três arquivos que nunca entraram no Git
`b8-paginas` reprovou em 25/12. `/three.html` pede `granite-albedo.webp`, `granite-normal-opengl.webp` e `granite-roughness.webp` em `public/textures/rock/`, e num clone limpo dá 404.
- A cópia certa está no computador do operador. A origem é pública e tem licença MIT: `public/textures/rock/ATTRIBUTION.md` diz de onde vieram.
- Versione os três e também o `LICENSE-threejs-procedural-rocks-cliffs.txt`, que o texto cita e que não está no Git.
- Depois, `node tools/sertao/registrar.mjs b8-paginas`, no Passo 5.

### Passo 3 — Revisão da HUD (o pedido atual do operador)
Tudo está em `docs/propostas/2026-12-29-revisao-da-hud.md`: notas, os dez pedidos do avaliador com a situação de cada um, medidas e ferramentas.
- Nota atual da interface: **1,5**; a meta é 2,3 sem nenhum zero. Foram três avaliações, todas reprovadas.
- O último lote de correções não teve novo julgamento.
- Dependem de decisão do operador: recolher a dica por padrão, trocar "Apagar roça" por "Apagar", tirar a placa do nome.

### Passo 4 — Régua visual do jogo (K-ARTE-REGUA-FINAL)
Dez cenas nos perfis alto e leve. A meta é média 2,3 com toda nota de 2 para cima.
- Última nota independente, em 28/12: **2,1 no alto e 2,0 no leve. Reprovada.**
- Depois dela entraram e foram conferidos por teste e foto: mira no alvo, feira em movimento, chão com desenho, muro sem vão, luz e taipa, batalha de longe, papel arrumado e tropa de muitas classes. **Falta a quarta avaliação**, por quem não viu notas nem diário.
- Faltam o filme de perto no perfil leve e a cena com e sem enfeites no perfil alto (aceite 3 de K-ARTE-EFEITOS-NO-LIMITE).
- O avaliador da HUD, em 29/12, ainda viu na tela inteira: sombra sem direção, gente com o mesmo corpo e chapéu, chão lavado, cangaceiros de blocos e névoa laranja na capa. É uma avaliação diferente da régua, com outra rubrica. Transformar isso em trabalho pede o OK do operador e aceite próprio.

### Passo 5 — Provas de tela, com o visual congelado
`npm run build:sertao` antes, árvore limpa, uma por vez. O registro escreve em `docs/propostas/`: commite os resultados em blocos, **com nenhuma prova rodando**, porque ela apaga as fotos antigas no começo.

1. **B0 a B6**, cerca de 50 minutos somados: `b0-mesma-partida b0-isolamento b2-parar-dividir-juntar b2-bando-na-tela b3-percursos-na-tela b3-percurso-tropa-depois-da-batalha b3-resposta-aos-controles b3-sem-texto b3-doze-vistas-da-vila
   b3-duas-rodadas-comparadas b4-sem-alocacao-por-ator-no-navegador b4-ponte-sem-rastro-no-build b4-dez-mapas-e-salas-no-build b4-celula-tela-celula-no-build b4-sigilo-e-aliados-no-build b5-casas-no-build b5-ciclo-no-build b5-cadeias-no-build
   b6-elenco-no-build b6-golpes-no-build b6-batalha-no-build b6-movimento-no-build b6-lado-local b6-dois-clientes-no-build`
2. **`b7-campanha-no-build`:** as dez fases perdidas e vencidas com mouse e teclado. Levou 9 h 13 min na última vez. Foi interrompida na fase 1 em 29/12, a pedido do operador, sem resultado.
3. **`b8-telas-e-teclado`** (1 h 20 min), **`b8-falhas-herdadas`** (23 min) e **`b8-paginas`** (10 min).
4. As que valem hoje e olham a tela também vencem com a revisão: refaça `b7-roteiro-na-tela`, `b7-paisagens-no-build`, `b8-hud`, `b8-som-da-partida` e `b8-manifesto` se o placar disser que ficaram antigas.

### Passo 6 — Só no computador do operador
- `b8-desempenho-rtx-120`, `-rtx-300`, `-rtx-600`, `-rtx-1000`, `b8-desempenho-radeon-120`, `-radeon-300` e `-radeon-registro`. O orçamento do quadro sai deles. A meta de esforço de 600 unidades a 45 FPS na RTX consta como não medida no placar.
- `b8-regua-cenas-alto` e `b8-regua-cenas-leve`, as fotos da régua do Passo 4.
- **`b8-sessenta-minutos`: nunca rodou.** Uma hora na mesma aba, mais dez trocas de mapa.

### Passo 7 — Pessoas
Pendente do operador, e nenhum agente substitui: reconhecimento em meio segundo, partida sem instruções, dificuldade e diversão, e a escuta do som.

### Passo 8 — Fechamento
No computador do operador, com a árvore limpa e nada mais rodando:
```bash
node tools/sertao/fechar.mjs
```
```bash
node tools/sertao/placar.mjs --final
```
O primeiro roda `verify`, `build:sertao`, `shot:todos`, `determinismo`, `test:longo` e `selo:longo` no mesmo commit. Ele não foi rodado sobre a versão atual, nem a suíte transladada inteira. O campo `envio` do placar aponta para um commit antigo (`50724a69`) e precisa ser atualizado.

### Fora deste escopo
`test-results.json` tem duas features em `false`: `E-ENTREGA-PUBLICACAO-link-no-itch` e `I-ENTREGA-PLAYTEST-gente-de-fora-joga`. As duas dependem do operador. `BUGS.md` não tem bug aberto. As perguntas em aberto de outubro no `PROGRESS.md` são da arte 2D antiga.

## 4. Armadilhas já pagas
- Build velho é recusado pelas provas de tela: refaça com `npm run build:sertao` a cada commit de código.
- `public/sertao-novo/manifesto.json` confere hash e id único. Arquivo novo de arte: `node tools/sertao/manifesto.mjs`.
- Máquina sem placa de vídeo é lenta. Tempo estourado ali não é defeito do jogo, e também não é prova aprovada.
- No contêiner do Claude, `npm run shot` pede `CANGACO_SHOT_NUVEM=1 CANGACO_CHROMIUM=/opt/pw-browsers/chromium`. Em outra nuvem o caminho do Chromium é outro; no computador do operador não use as duas variáveis.
- Registrar uma prova exige as entradas dela commitadas.
- `docs/rascunho-b7-roteiros/` não vai para a linha principal.

## 5. Texto para abrir a sessão no ChatGPT

```text
Continue o jogo Piancó 3D no repositório dellanio/cangaco-game, ramo 3d/reconstrucao-sertao (não use a main).
Antes de mudar qualquer coisa, leia AGENTS.md, CLAUDE.md inteiro e docs/propostas/2026-12-29-pendencias-para-continuar.md, e rode node tools/sertao/placar.mjs.
Siga a ordem do documento: Passo 1 e Passo 2, depois a revisão da HUD (Passo 3, com docs/propostas/2026-12-29-revisao-da-hud.md).
Escreva o aceite no BUILD_PLAN.md em commit próprio antes do código, rode npm run verify:rapido a cada commit e envie em avanço direto para o mesmo ramo.
Não rode as provas longas de tela enquanto o visual não estiver congelado. Não gaste créditos, não publique e não abra pull request sem me perguntar.
Ao terminar cada passo, pare, mostre as fotos e diga o que foi verificado, o que é hipótese e o que falta.
Comece me dizendo o que entendeu do estado atual e o que vai fazer primeiro.
```
