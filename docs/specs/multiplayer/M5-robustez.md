# M5 — robustez: o servidor como juiz, voltar para a partida, pausa e desistência

Três itens, nesta ordem: **J-SAVE-JUIZ-NO-SERVIDOR**, **J-SAVE-VOLTAR-PARA-A-PARTIDA**, **J-TELA-PAUSA-E-DESISTENCIA**.
Pré-requisito: M4 fechado e jogado pelo operador.

## J-SAVE-JUIZ-NO-SERVIDOR
**Objetivo:** o servidor roda a própria cópia de cada partida. Ele sabe **quem** divergiu e tem sempre o estado
atual para quem voltar.
- **R1.** Cada sala em partida roda num `worker_thread` próprio (a sim não pode travar o laço de mensagens). O worker
  recebe os turnos da mesa (M3) e roda `step`; a cada checkpoint, calcula o hash.
- **R2.** Desync: o hash do juiz é a referência. O lado cujo hash difere recebe `desync`; os outros seguem se ainda
  houver ≥ 2 lados de acordo com o juiz (senão a partida para para todos). Nos dois casos, o servidor grava em
  `server/desyncs/<codigo>-<tick>.json` a gravação (M0) e os hashes de cada lado.
- **R3.** O juiz fica para trás no máximo `juizAtrasoMaxTicks` (dado, 50); se ficar mais, a evidência registra.
- **Aceite** (`tests/J-SAVE-JUIZ-NO-SERVIDOR.test.ts`): (1) com três clientes simulados, um deles com o estado
  adulterado no tick 1 000, só ele recebe `desync`, e o arquivo de desync tem a gravação que reproduz o hash do juiz;
  (2) 20 salas 1x1 simultâneas, cada uma com 6 000 ticks de roteiro: nenhum juiz passa do atraso máximo. O tempo de
  CPU por sala vai para `test-output/J-SAVE-JUIZ-NO-SERVIDOR.json` (evidência, não asserção). **Medir na máquina da
  OCI** e registrar no PROGRESS quantas salas ela aguenta.

## J-SAVE-VOLTAR-PARA-A-PARTIDA
**Objetivo:** quem cai abre o mesmo link e volta para a partida em curso.
- **R1.** `entrar` com o `token` da vaga, durante a partida: o servidor manda `retomar { save, tick, turnos }`, com o
  save do juiz e os turnos já emitidos depois dele.
- **R2.** O cliente carrega o save (`carregar`, `src/sim/save.ts:79`), roda os turnos pendentes o mais rápido que
  puder (sem desenhar) e volta ao ritmo. Enquanto isso, os outros veem "Esperando <nome>…".
- **R3.** Voltar antes de `quedaToleradaSegundos` cancela a derrota por queda.
- **Aceite:** (1) teste com o servidor real: o cliente B fecha o socket no tick 1 500, reabre no 1 800 com o token,
  alcança o tick dos outros e os hashes voltam a bater no checkpoint seguinte; (2) token errado ou de outra sala não
  recupera vaga; (3) roteiro: a página B recarrega (F5) no meio da partida e volta para a mesma partida.

## J-TELA-PAUSA-E-DESISTENCIA
- **Pausa:** qualquer jogador pede; a pausa vale no tick T+2 para todos (um comando de sistema `Pausar`, como o
  `Surrender`, aplicado pelo servidor). Despausa quem pausou, ou qualquer um depois de `pausaMaxSegundos` (dado, 120).
  Cada jogador tem `pausasPorPartida` (dado, 3). A tela mostra quem pausou e o tempo.
- **Velocidade:** o dono escolhe 1x/2x/3x no saguão; fixa durante a partida. Todos os clientes usam o mesmo
  `tickMs / velocidade`; o servidor confere que nenhum cliente manda pacote para muito além do turno atual
  (`atrasoTicks + 10`).
- **Desistir:** botão no menu da partida, com confirmação; manda o `Surrender` do próprio lado.
- **Aceite:** (1) por tabela, a regra da pausa (quem pode despausar, o limite, o tempo máximo); (2) teste com o
  servidor real: a pausa para os dois no mesmo tick e o despausar retoma os dois; (3) roteiro: B desiste pelo menu e A
  vê a tela de vitória.

## Fora do escopo
Trocar a velocidade no meio da partida; observadores; replay pela tela.
