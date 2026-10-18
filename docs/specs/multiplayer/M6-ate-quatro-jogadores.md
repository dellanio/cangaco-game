# M6 — até quatro jogadores: times e mapas

Dois itens: **J-COMBATE-TIMES-E-QUATRO-LADOS** e **J-TERRENO-MAPAS-PARA-QUATRO**. Pré-requisito: M5 fechado.

## Tarefa 1 — a medida que abre (ou não) a fase
Antes de qualquer código: uma escaramuça com **4 vilas cheias** (quatro lados de IA, o mapa maior de escaramuça que
existir, 30 min de jogo) roda no Node e no Chromium da máquina mais fraca que o operador quer suportar (perguntar
qual). Grava em `test-output/J-COMBATE-TIMES-E-QUATRO-LADOS-medida.json` o tempo de tick (média, p95, p99).
- **Se o p95 passar de 50 ms** (metade do tick de 100 ms): **pare** e escreva no PROGRESS (`## Perguntas em aberto`)
  o número e as saídas (mapa menor, limite de unidades, 3 jogadores no máximo). É decisão do operador.
- Se passar, segue.

## J-COMBATE-TIMES-E-QUATRO-LADOS
- **R1.** `state.times: Record<string, number>` (lado → time). Sem a chave, cada lado é seu time (o M1).
- **R2.** Aliados não se atacam: `AttackUnit`/`AttackBuilding` contra lado do mesmo time são recusados; a IA não
  escolhe alvo aliado; projétil não fere aliado (conferir `src/sim/systems/projeteis*` e `combate.ts`).
- **R3.** Névoa: o time compartilha o que vê (o `descoberto` e a visão de um lado valem para os aliados). Fica como
  decisão do operador desligar isso por sala; por padrão, compartilhada.
- **R4.** Vitória por time: a partida acaba quando restam lados de um só time.
- **R5.** Saguão: até 4 vagas; o dono escolhe o time de cada vaga (A/B, ou "cada um por si").
- **Aceite** (`tests/J-COMBATE-TIMES-E-QUATRO-LADOS.test.ts`): (1) por tabela, ataque a aliado recusado e a inimigo
  aceito; (2) 2x2 por 3 000 ticks com IA nos quatro lados: nenhum dano entre aliados (soma de dano por par de lados vai
  para a evidência, e a de aliados é 0); (3) névoa compartilhada no time; (4) com os dois lados do time B caídos, o
  time A vence; (5) o teste do servidor do M4 com 4 clientes (2 humanos + 2 IA, depois 4 humanos) mantém os hashes
  iguais por 3 000 ticks.

## J-TERRENO-MAPAS-PARA-QUATRO
- **R1.** Pelo menos dois mapas de escaramuça para 3–4 vilas, pelo gerador que já faz os mapas
  (`docs/HANDOFF.md` diz onde), com as posições iniciais simétricas o bastante: cada vila com o mesmo tanto de pedra,
  madeira, água e chão para fazenda num raio fixo (os números da conferência em dado).
- **R2.** Cada mapa declara `maxJogadores`; o saguão só oferece o mapa que cabe nas vagas abertas + IA.
- **Aceite:** (1) a conferência de equilíbrio por tabela (os recursos de cada início dentro de 10% da média);
  (2) roteiro com o saguão de 4 vagas, a partida começando e a captura do mapa inteiro aberta.

## Fora do escopo
Mais de 4 jogadores; alianças que mudam durante a partida; comércio entre jogadores.
