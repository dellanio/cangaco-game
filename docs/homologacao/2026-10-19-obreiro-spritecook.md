# I-ARTE-OBREIRO-SPRITECOOK — Obreiro no estilo fornecido pelo operador

Worktree: `D:/projetos-pessoal/cangaco-game-codex-unidades-pintadas`, branch `codex-unidades-pintadas`. Aceite anterior à implementação: `f2cf364f`. Sem merge ou alteração da main.

## O que mudou

O piloto pintado passa a usar o personagem fornecido pelo operador: rosto, capacete de couro, torso musculoso, avental, botas e marreta. Aproveitei as fontes e sequências originais do SpriteCook presentes na pasta indicada, sem nova geração nem consumo de crédito. A fonte da outra worktree ficou intacta. A picareta de `base_v2.png` não entra.

São 25 fontes: cinco poses de repouso, cinco sequências de caminhada e quinze de trabalho. Cada sequência tem oito desenhos reais; o repouso tem uma pose, declarada como uma pose. Cinco vistas canônicas mais três espelhos resolvem as oito direções. O alias `trabalhar` resolve o ciclo real de martelar. Todos os demais assets do piloto e os atlas anteriores permanecem preservados.

Atlas separado: `assets/sprites/units/obreiro-spritecook-pintado/laborer.png`, JSON e manifesto ao lado. Fontes, registro original, master e derivação: `assets/base/units/obreiro-spritecook-pintado/`. Números: `data/obreiro-spritecook-pintado.json`. Cada quadro tem 96×96; repouso mede 81 px de altura, pés na linha 90; atlas 1536×1632 e master 3072×3264. Escala uniforme por sequência; translação de registro sem recentralizar horizontalmente cada quadro. Sem deformação de membros, pintura ou limpeza de alfa por script.

## Verificado até esta nota

- Sete testes específicos passaram, incluindo origem/hashes, canvas, altura, pés, bordas, quadros distintos, mudança nas pernas e braços, oito direções, espelhos, durações e preservação do legado. Os sete testes do piloto anterior também passaram antes da inclusão da fixture adicional.
- Abertura real por comandos e `step`: marcha registrada no tick 123 (`u7`), nivelamento no tick 254 (`u8`) e martelada em prédio no tick 357 (`u7`). Sem injetar estados de animação no render nem alterar `src/sim/`.
- Primeiro cenário de marcha era curto: um tile só fornecia cinco índices antes da espera de material. O roteiro recusou corretamente; foi substituído por uma marcha real com pelo menos três tiles. A exigência de quadros distintos foi mantida.
- Primeira rodada válida do shot: saída 0, 10 capturas, 91 afirmações. Atlas efetivamente desenhado verificado pelo hash de seu Blob. Caminhada, nivelamento, martelada e passo despausado; zooms 2/1/0,5; controle normal com atlas anterior.
- A medição do centroide de toda a faixa inferior incluía a marreta, produzindo 5–6 px aparentes. O rastreamento anatômico das solas da pose inicial mediu 0–1 px no material atual. A sonda deslocada artificialmente em 6 px é acusada, contra o limite de 3 px. O método não garante correspondência válida em qualquer imagem arbitrária com grande oclusão; a revisão visual continua obrigatória.
- Revisão independente inicial `revisao_builder_spritecook`: APTO restrito para repouso, caminhada e trabalho. Abriu as cinco poses, `walk_s/e`, `martelar_s/l`, atlas, prancha de apoio e oito capturas de jogo (1,2,3,4,7,8,9,10). Não encontrou bloqueador concreto, recorte opaco ou drift visual das botas. Falta complementar as prévias de três solos e tint 0,8.

## Capturas e prévia

Capturas de jogo: `screenshots/I-ARTE-OBREIRO-SPRITECOOK-{1..10}-*.png`. O principal abriu a captura 7, martelada em zoom 2. Rodada ampliada com prévias de solos, zooms e luz reduzida em andamento; registrar o resultado final abaixo.

Prévia animada: `test-output/obreiro-spritecook-ciclos.html`, gerada por `tools/prever-obreiro-spritecook.mjs`. Permite ver as oito direções, selecionar cada ação, pausar e avançar quadro por quadro. É uma prévia de arte, separada do jogo real; não substitui a prova de construção pelo step.

Provas: `test-output/obreiro-spritecook-{fixture,apoio,no-jogo}.json` e `I-ARTE-OBREIRO-SPRITECOOK-shot.json`.

## Limites e preservação

A morte continua no atlas antigo, pixel a pixel, explicitamente legada. Não declarar unidade inteira com todos os estados pintados. A referência do operador reabre somente o Obreiro; as outras 28 unidades continuam fora da fila de geração. Não houve nova geração de personagem nesta integração.

A candidata reprovada do contorno da serra está preservada no stash `4941ee4f953d05e2893707c9a72730829b4666dc`, mensagem `contorno-serra-candidata-reprovada-preservada-antes-do-builder-spritecook`. Continua pendente, sem perda de código ou provas. Não misturar sua reprovação com o resultado deste Obreiro.

Sem alterações em `assets/manifest.json`, `src/sim/`, `GameState`, main, `.claude/` ou `test-results.json`. Não foram executados testes completos ou longos; somente dirigidos, shots e o portão rápido. Resultado final do portão ainda a registrar.

## Fechamento técnico desta integração

Rodada ampliada do shot: **saída 0, 31 capturas, 109 afirmações**. As dez primeiras são de jogo; 11–28 são prévias de três solos × três zooms × tint 1/0,8; 29–31 mostram os ciclos adicionais. As capturas de prévia ficaram pausadas no quadro 1/8 e, isoladamente, não provam animação. Os ciclos completos foram conferidos nas fontes/atlas e o runtime publicou quadros distintos durante a atividade real.

Revisão independente complementar: APTO restrito, após abrir 11,12,19,20,27,28,29,30,31. Sem bloqueador concreto; silhueta, capacete e marreta legíveis, separação entre pele/couro/ferramenta preservada com tint 0,8 e espelhos alinhados. A primeira rodada já havia aberto oito capturas de jogo e as fontes. O principal abriu a captura 7 de jogo e as prévias 13,28,29. Não alegar que todas as 31 imagens foram inspecionadas pelo principal ou pelo revisor.

`npm run verify:rapido`: **saída 0**, 203 testes em 28 arquivos, 59 s; typecheck/lint sem erros; validate:data com 36 arquivos, dez fases e zero erros. Guardas dirigidas adicionais: **52 testes em quatro arquivos**, saída 0 — F04 (grid ortogonal), F17f (manifesto), piloto anterior e escala do Obreiro. Os erros iniciais de tipos/lint nos arquivos novos foram corrigidos sem afrouxar verificações.

Jogo desta worktree servido em `http://localhost:5202/?arte=pintada&depuracao=serf,laborer&semNevoa`. Prévia em `http://localhost:5202/test-output/obreiro-spritecook-ciclos.html`. A abertura das duas abas no Codex foi enfileirada pela ferramenta; não confundir esse retorno com inspeção visual adicional.

A morte continua legada e o objetivo integral do mapa continua aberto. Esta integração não aprova a candidata reprovada da serra nem altera as outras unidades.

Rechecagem final de whitespace: rápido 0 novamente, mesmos 203 testes/28 arquivos, 56 s. Servidor 5202 confirmado por HTTP 200 e id da configuração correto; 26 arquivos originais (25 PNGs e registro) conferidos por hash na pasta SpriteCook de origem. Arquivo acessório das fontes, derivados e 31 capturas: `D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/obreiro-spritecook-integracao-20261019/`.
