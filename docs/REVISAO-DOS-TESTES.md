# Revisão dos testes (2026-10-17)

Pedido do operador: "percebi a alta quantidade de testes do jogo; revise se todos são necessários". Nenhum teste foi
apagado. **As propostas 1 e 2 foram aprovadas e feitas** (2026-10-17, I-ENTREGA-SUITE-MAIS-RAPIDA): os 19 lentos estão
na suíte longa, e 166 roteiros foram para `tools/shots/arquivo/` (53 de regressão ficam no `shot:todos`, ~33 min).
As 3 e 4 esperam o operador.

## O que existe (medido)

| Camada | Quantidade | Custo |
|---|---|---|
| Testes Vitest (`tests/*.test.ts`) | 411 arquivos, cerca de 2 900 testes | ~15 min somando os workers; ~2,5 min de relógio no `verify` completo |
| Suíte longa (`*.longo.test.ts`) | 5 arquivos | roda só no fechamento |
| Roteiros de tela (`tools/shots/*.js`, fora os `_`) | 219 | 8 574 s (2h20) no último `shot:todos` medido (2026-10-15, 192 roteiros) |

Na última corrida do `verify:rapido` (311 arquivos, 2 718 testes):

| Tipo | Arquivos | Testes | Segundos (soma dos workers) |
|---|---|---|---|
| Simulação (economia, combate, IA, movimento) | 229 | 2 215 | 826 |
| Tela, ferramentas e guardas de processo | 63 | 355 | 55 |
| Arte (manifesto, atlas, PNG) | 19 | 148 | 10 |

- **19 arquivos levam 15 s ou mais e somam 474 s, mais da metade do tempo.** Os maiores:
  I-MOVIMENTO-COLISAO-CIVIL-LIGADA (56 s), I-COMBATE-CAMPANHA-JOGADA (54 s), F10-falhas (39 s),
  BUG-CIVIL-RECUA-NO-DESENHO (26 s), F-REPL-a-toco-rebrota (26 s), LOTE3-fases-quatro (26 s), F-IA-DIFICULDADE (25 s),
  F19-cadeia-do-pao (23 s), F-TERRENO-NEVOA-DESCOBERTO (22 s), I-TERRENO-DEZ-MAPAS-DA-CAMPANHA (20 s),
  F19b-cadeia-da-carne (19 s), F09-sistema (19 s), F10-astar (19 s), C-IA-02c (18 s), C-IA-04 (18 s), F-REPL-b (17 s),
  C-IA-02a (17 s), F20b-fome (16 s), C-IA-02b (15 s).
- 191 arquivos levam menos de 1 s: o custo está concentrado.
- Esses arquivos lentos são os que estouram o teto de 5 s sob carga (F24a, F17f, LOTE3): o ruído intermitente do
  `verify:rapido` vem deles.

## O que é necessário e o que não é

**Necessário, não mexer:** os testes de invariante (determinismo, JobBoard e reservas, `step` preservando os campos
opcionais, `sim/` sem `phaser`), os portões (`PORTOES-verify`, trava de testes, `pre-push`) e o teste de cada regra de
simulação que o jogador sente. Eles são o que deixa o trabalho verificável sem alguém olhando a tela (CLAUDE.md §2).

**Propostas, em ordem de ganho** (cada uma pede o sim do operador):

1. **Mover os 19 lentos para a suíte longa** (`*.longo.test.ts`), como já foi feito com os cinco primeiros. O
   `verify:rapido` e o `verify` completo caem para menos da metade, e o intermitente de 5 s some. Eles continuam
   rodando no fechamento do bloco.
2. **Aposentar os roteiros de tela de evidência única.** Muitos dos 219 roteiros provaram uma feature uma vez (uma
   prancha, uma captura de arte) e hoje só repetem a mesma foto. Proposta: separar ~40 de regressão (os que exercitam
   gesto do jogador: construir, rua, Desfazer, painel, gaveta, tropa, campanha) e mover o resto para
   `tools/shots/arquivo/`, fora do `shot:todos`.
3. **Fundir os testes de arte de manifesto.** Os 19 arquivos de arte conferem, cada um, o tamanho do PNG, o anchor e a
   origem de alguns assets. Um validador só do manifesto (todas as entradas, num laço) cobre o mesmo, e cada asset novo
   deixa de pedir um arquivo de teste.
4. **Testes que afirmam números de balanceamento** (vazão em N ticks, "a fazenda entregou X"): a regra do operador já diz
   que teste afirma mecânica, não balanceamento. Os que ainda afirmam número (F-CAL-b, LOTE3 vazão, F19/F19b) podem
   virar evidência gravada em `test-output/` em vez de `expect`.

**Não recomendo** reduzir a cobertura de simulação: os 2 215 testes de sim são a maior parte da segurança do projeto, e
o custo deles se resolve com a proposta 1 sem perder nada.
