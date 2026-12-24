# Bugs abertos

Só o que está aberto. Bug corrigido **sai deste arquivo no mesmo commit que o
corrige** — o histórico do git é o arquivo morto. Isso mantém o arquivo curto e
barato de carregar em toda sessão.

Registre com `/bug` ou edite à mão. Se não souber a feature, escreva `?`.

**Severidades e o que cada uma provoca:**
- `trava` — interrompe a fila do BUILD_PLAN; é a próxima coisa a ser feita.
- `errado` — vira a chave da feature para `false` em `test-results.json`.
- `feio` — vai para `## Polimento` e não bloqueia nada.

---

## Modelo

```markdown
## BUG-000 — resumo em uma linha
- feature: F##-nome
- severidade: trava | errado | feio
- repro: repro/AAAA-MM-DD-x.json (semente, tick)
- esperado: o que a regra diz que deveria acontecer
- observado: o que aconteceu
- evidência: screenshots/bug-000.png
- status: aberto
```

---

## Abertos

## BUG-PASSO-CORTA-QUINA — o desvio e o socorro atravessam a diagonal entre duas árvores e prendem o soldado
- feature: F18e (a quina fechada proíbe a diagonal) e C5 (o desvio de militares)
- severidade: trava
- repro: Piancó (`fase-01-pianco`) com o jogador que monta vila; no passo 9.283 o `u17` vai de (31,23) para (32,22), com árvore em (31,22) e em (32,23)
- esperado: a diagonal pede as duas quinas livres, como na marcha
- observado: ele entra num bolso cercado e nenhuma marcha o tira de lá; o grupo espera até ele morrer de fome
- evidência: `PROGRESS.md`, 2026-12-24
- status: aberto; conserto em `K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA`

## Polimento

Os três bugs de oscilação de tempo que moravam aqui (BUG-D na F-T1, BUG-E na F-T2b e,
antes deles, o BUG-001 na F09) saíram em 2026-09-24 com a regra que os dissolveu:
**medida de relógio é evidência da sessão, nunca asserção** — `CLAUDE.md` §8, decisão
do operador. A regra antiga daqui ("alargar o teto com o número medido") está **revogada**:
ela consertava a asserção em vez de perguntar se aquele eixo podia ser asserção.
