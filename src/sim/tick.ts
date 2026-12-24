import { recusaNaPaz } from './paz';
import type { ComandoComLado } from './commands';
import type { GameEvent, GameState } from './state';
import { avisosDaTropaComFome } from './condicao';
import { eventoDaEstacao } from './clima';
import { abrirTickDeEscrita, fecharTickDeEscrita, novaEtapaDeEscrita } from './units/movimento';
import type { GameData } from './data/types';
import { gameData } from './data';
import { registrarConclusoes } from './desbloqueio';
import { regenerar } from './recursos';
import { aplicarPlaceBlueprint } from './systems/build';
import { aplicarDemolishBuilding } from './systems/demolicao';
import { aplicarAttackBuilding, sistemaDoCerco } from './systems/cerco';
import { aplicarSetBuildingRepair } from './systems/reparo';
import { aplicarSetStorehouseAccept } from './systems/armazem';
import { aplicarSetWareDistribution } from './systems/distribuicao';
import { sistemaDaRegeneracao } from './systems/regeneracao';
import { aplicarTrainSoldier } from './systems/quartel';
import { sistemaDosAtaques } from './systems/ataque';
import { aplicarOrdemDeBando, sistemaDosGrupos } from './systems/grupos';
import { aplicarMoveUnits, sistemaDaMarcha, sistemaDaRodaFechada } from './systems/marcha';
import { aplicarStormAttack, sistemaDaCarga } from './systems/carga';
import { aplicarFeedUnits } from './systems/alimentar';
import { aplicarAttackUnit, sistemaDoCombate } from './systems/combate';
import { aplicarConvertUnit, sistemaDoPadre } from './systems/padre';
import { sistemaDoAcude } from './systems/acude';
import { sistemaDaTorre } from './systems/torre';
import { sistemaDaIA } from './systems/ia';
import { sistemaDaFase } from './systems/fase';
import { resultadoDaPartida } from './partida';
import { verificarPosse } from './posse';
import { LADO_DO_JOGADOR } from './state';
import { avancarNevoa } from './nevoa';
import { aplicarSetTrade, sistemaDaFeira } from './systems/feira';
import { aplicarHireMercenary } from './systems/prefeitura';
import { sistemaDosProjeteis } from './systems/projeteis';
import { aplicarCancelTraining, aplicarEnqueueTraining, sistemaDasEscolas } from './systems/escolas';
import { aplicarDemolishRoad, aplicarPlaceRoad } from './systems/estradas';
import { aplicarPlowField, aplicarUnplanField } from './systems/campos';
import { gerarTarefas, sanearTarefas } from './systems/jobs';
import { aplicarSetBuildingPaused } from './systems/pausa';
import { aplicarSetProductionQuota } from './systems/cota';
import { aplicarSetBuildingMode } from './systems/modo';
import { sistemaDosEspecialistas } from './systems/especialistas';
import { sistemaDaFome } from './systems/fome';
import { sistemaDaLargadaEmCiclo, sistemaDaPorta, sistemaDoEmpilhamento, sistemaDoEmpurrao, sistemaDoPassoComecado } from './colisao';
import { sistemaDosLaborers } from './systems/laborers';
import { sistemaDosSerfs } from './systems/serfs';

/**
 * A unica porta de entrada da simulacao.
 * Pura: nao muta `state` nem `commands`, devolve um estado novo.
 *
 * Os comandos rodam EM ORDEM dentro do tick, cada um sobre o estado que o
 * anterior deixou (dois `PlaceBlueprint` na mesma posicao, na mesma lista: o
 * segundo e rejeitado). O serf (F10) ja roda aqui; os sistemas com
 * relogio que faltam (produce, eat, combat) entram nas features deles.
 *
 * `dados` e injetavel pelo mesmo motivo de `createInitialState`: um teste prova
 * que nenhum numero foi digitado em `sim/` trocando o dado.
 */
export function step(
  state: GameState, commands: readonly ComandoComLado[], dados: GameData = gameData,
): GameState {
  // copia na escrita, uma vez por tick (`comUnidade`, units/movimento.ts)
  abrirTickDeEscrita();
  try { return passo(state, commands, dados); } finally { fecharTickDeEscrita(); }
}

/** Cada sistema (e cada comando) abre uma etapa de escrita: a copia de `porId` so e reaproveitada dentro dele.
 *  O tick passa a um sistema estados de etapas anteriores (ex.: `sistemaDaPorta(empurrado, ...)`), e esses nao
 *  podem mudar depois de entregues. */
function etapa<A extends unknown[], R>(f: (...args: A) => R): (...args: A) => R {
  return (...args: A) => { novaEtapaDeEscrita(); return f(...args); };
}

function passo(state: GameState, commands: readonly ComandoComLado[], dados: GameData): GameState {
  const tick = state.tick + 1;
  const events: GameEvent[] = [{ type: 'tick-advanced', tick }];

  let atual = state;
  for (const comandoCru of commands) {
    // C-IA-03b: em paz, ordem de exercito e treino no quartel sao recusados (sim/paz.ts). Antes da posse, como
    // sempre foi: a recusa por paz vale para qualquer autor, e o motivo dela e o que o jogador le.
    const naPaz = recusaNaPaz(atual, comandoCru);
    if (naPaz !== null) {
      events.push(naPaz);
      continue;
    }
    // J-SAVE-LADO-DO-COMANDO (R1): sem `lado`, vale o do jogador. A posse (R2) tira o que e de outro lado
    const lado = comandoCru.lado ?? LADO_DO_JOGADOR;
    const posse = verificarPosse(atual, comandoCru, lado);
    if (!posse.ok) {
      events.push(posse.evento);
      continue;
    }
    const command = posse.comando;
    switch (command.type) {
      case 'PlaceBlueprint': {
        const resultado = etapa(aplicarPlaceBlueprint)(atual, command, lado, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'PlaceRoad': {
        const resultado = etapa(aplicarPlaceRoad)(atual, command, lado, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'PlowField': {
        const resultado = etapa(aplicarPlowField)(atual, command, lado, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'UnplanField': {
        const resultado = etapa(aplicarUnplanField)(atual, command);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'DemolishRoad': {
        const resultado = etapa(aplicarDemolishRoad)(atual, command, lado, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'DemolishBuilding': {
        const resultado = etapa(aplicarDemolishBuilding)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'EnqueueTraining': {
        const resultado = etapa(aplicarEnqueueTraining)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'CancelTraining': {
        const resultado = etapa(aplicarCancelTraining)(atual, command);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'SetBuildingPaused': {
        const resultado = etapa(aplicarSetBuildingPaused)(atual, command);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'SetBuildingMode': {
        const resultado = etapa(aplicarSetBuildingMode)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'SetProductionQuota': {
        const resultado = etapa(aplicarSetProductionQuota)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'AttackUnit': {
        const resultado = etapa(aplicarAttackUnit)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'MoveUnits': {
        const resultado = etapa(aplicarMoveUnits)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'StormAttack': {
        const resultado = etapa(aplicarStormAttack)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      // K-COMBATE-PARAR-DIVIDIR-JUNTAR
      case 'HaltGroup':
      case 'SplitGroup':
      case 'LinkGroups': {
        const resultado = etapa(aplicarOrdemDeBando)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'FeedUnits': {
        const resultado = etapa(aplicarFeedUnits)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'SetTrade': {
        const resultado = etapa(aplicarSetTrade)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'HireMercenary': {
        const resultado = etapa(aplicarHireMercenary)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      // I-COMBATE-CONVERTER: o padre vai converter o militar inimigo
      case 'ConvertUnit': {
        const resultado = etapa(aplicarConvertUnit)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'TrainSoldier': {
        const resultado = etapa(aplicarTrainSoldier)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'SetBuildingRepair': {
        const resultado = etapa(aplicarSetBuildingRepair)(atual, command);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'SetStorehouseAccept': {
        const resultado = etapa(aplicarSetStorehouseAccept)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'SetWareDistribution': {
        const resultado = etapa(aplicarSetWareDistribution)(atual, command, lado, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      case 'Surrender': {
        if (!(atual.desistiram ?? []).includes(lado)) atual = { ...atual, desistiram: [...(atual.desistiram ?? []), lado] };
        break;
      }
      case 'AttackBuilding': {
        const resultado = etapa(aplicarAttackBuilding)(atual, command, dados);
        atual = resultado.state;
        events.push(...resultado.events);
        break;
      }
      default: {
        // Exaustividade: acrescentar um membro a `Command` sem tratar aqui
        // reprova o `typecheck` (este `never` deixa de compilar). Aqui `command` ja
        // e `never`: a uniao tem membros de verdade (F08). Na F07, com UM unico
        // membro, o TypeScript nao estreitava `command` (so filtra membros de uma
        // uniao) e a atribuicao era da discriminante — o que deixa de compilar
        // assim que a uniao cresce, porque `command.type` nao existe em `never`.
        // O throw cobre o que o compilador nao ve: comando fora da uniao vindo de
        // um save corrompido.
        const naoTratado: never = command;
        throw new Error(`step: comando desconhecido ${JSON.stringify(naoTratado)}`);
      }
    }
  }

  // O JobBoard, os serfs e os laborers, nesta ordem, depois dos comandos (para ver a
  // estrada demolida e a obra plantada neste mesmo tick): revalida o que existe (release em
  // todo ramo de falha); os serfs agem sobre o quadro ja saneado (F10); os laborers DEPOIS
  // dos serfs e ANTES de `gerarTarefas` (F11c) — assim um nivelamento que termina neste tick
  // ja abre a tarefa de material no mesmo tick; so entao se cria o que falta, para que o que
  // um serf ou laborer libera seja recriado no mesmo tick.
  // F-CERCO-a2: a tropa com ordem golpeia ANTES do saneamento, pelo mesmo motivo de o
  // `DemolishBuilding` ser comando: o predio que cai neste tick tem as tarefas e o
  // ocupante liberados por `sanearTarefas` neste MESMO tick, e nenhuma tarefa atravessa
  // o fim do tick apontando para predio que nao existe.
  // F28c: a cura antes do cerco, sem evento (nenhum aceite nem tela o consome).
  // F26a/F28a: a marcha e a luta junto do cerco — as ordens diretas da tropa, sem
  // JobBoard. A luta depois da marcha: quem chegou encostado neste tick ja pega o contato.
  // F28-IA: a IA da as ordens dela ANTES da marcha e da luta, como o comando do
  // jogador vem antes dos sistemas
  // C2: os projeteis no ar chegam ANTES de tudo: o lancado neste tick so conta a partir do
  // proximo, e quem morre na chegada ja nao age neste tick
  const noAr = etapa(sistemaDosProjeteis)(atual, dados);
  events.push(...noAr.events);
  const comIA = etapa(sistemaDaIA)(etapa(sistemaDaRegeneracao)(noAr.state, tick, dados), dados, tick);
  events.push(...comIA.events);
  // C-COMBATE-01b: a carga depois da marcha e antes da luta, como ela
  // K-IA-ATAQUE-EM-FORMACAO: os ataques da IA mandam os bandos deles, como as ordens do jogador: antes da marcha e da luta
  const comAtaques = etapa(sistemaDosAtaques)(comIA.state, dados, tick);
  const lutaDaTropa = etapa(sistemaDoCombate)(etapa(sistemaDaCarga)(etapa(sistemaDaMarcha)(comAtaques, dados).state, dados).state, dados);
  events.push(...lutaDaTropa.events);
  // I-COMBATE-CONVERTER: o padre anda e reza depois da luta (quem morreu nela nao e convertido)
  const luta = etapa(sistemaDoPadre)(lutaDaTropa.state, dados);
  events.push(...luta.events);
  // F28b: a torre atira depois da luta e antes do cerco
  const torre = etapa(sistemaDaTorre)(luta.state, dados);
  events.push(...torre.events);
  const cerco = etapa(sistemaDoCerco)(torre.state, dados);
  events.push(...cerco.events);
  // I-COMBATE-FASE-ONDAS-E-OBJETIVOS: as ondas da fase e as contagens dos objetivos, depois do cerco
  // K-MOVIMENTO-RODA-FECHADA: depois de todos os que movem militar, a roda que se prendeu gira junta
  const missao = etapa(sistemaDaFase)(etapa(sistemaDaRodaFechada)(state, cerco.state, dados), dados, tick);
  events.push(...missao.events);
  const saneado = sanearTarefas(missao.state, dados);
  // F20b: a fome ANTES das tres familias e depois do saneamento. Antes, porque o
  // civil que cruza o limiar neste tick sai para comer neste tick, e quem morre nao
  // deve ser passado por uma FSM de familia; depois, porque a tarefa que ela libera
  // (colheita do faminto, tarefa do morto) tem de ser revalidada pelo gerador no fim
  // deste mesmo tick, e nao pelo saneamento do seguinte.
  // D-MOVIMENTO-01 (colisao civil) — o empurrao do ocioso vem antes das FSMs: o bloqueado anda no mesmo tick
  // I-MOVIMENTO-FILA-DE-CIVIS — a largada em ciclo (de frente ou rotacao) depois do empurrao: as duas antes das FSMs
  const empurrado = etapa(sistemaDaLargadaEmCiclo)(etapa(sistemaDoEmpurrao)(saneado.state, dados), dados);
  const fome = etapa(sistemaDaFome)(empurrado, dados);
  const serfs = etapa(sistemaDosSerfs)(fome.state, dados);
  const laborers = etapa(sistemaDosLaborers)(serfs.state, dados);
  // F14: os especialistas DEPOIS dos laborers (o predio que ficou pronto neste
  // tick so ganha vaga de ocupante no `gerarTarefas` do fim deste tick, e a vaga
  // e reclamada no tick seguinte) e ANTES de `gerarTarefas` (a ocupacao concluida
  // aqui tira a tarefa do quadro antes de o gerador olhar, entao ele nao recria
  // nada). Antes da escola por simetria com os outros: a unidade que NASCE neste
  // tick entra em `unidades.ordem` depois e comeca a andar no tick seguinte.
  const especialistas = etapa(sistemaDosEspecialistas)(laborers.state, dados);
  // F13: a escola DEPOIS dos serfs (o ouro entregue neste tick ja comeca o treino
  // neste tick) e ANTES de `gerarTarefas` (o ouro cobrado neste tick ja abre a
  // demanda do proximo pedido antes de o gerador olhar o quadro).
  // I-PRODUCAO-ACUDE-AGUA: a agua do Acude, depois do plantio do tick (quem semeou viu o nivel de antes)
  const escolas = etapa(sistemaDasEscolas)(etapa(sistemaDoAcude)(especialistas.state, tick, dados), dados);
  // F35: a feira fecha a troca DEPOIS das entregas do tick (o A que chegou agora ja
  // conta) e ANTES do gerador (o B novo ja ganha a tarefa de escoar neste tick)
  // D-MOVIMENTO-01c (empilhamento de fora do passo) — a porta: quem nasceu ou saiu de "dentro" para um tile ocupado espera ele vagar
  // I-MOVIMENTO-FILA-DE-CIVIS — quem a FSM tirou do meio de um passo termina o passo antes da porta
  atual = etapa(gerarTarefas)(etapa(sistemaDaFeira)(etapa(sistemaDoEmpilhamento)(etapa(sistemaDaPorta)(empurrado, etapa(sistemaDoPassoComecado)(empurrado, escolas.state, dados), dados), dados, true), dados), dados);
  events.push(
    ...saneado.events, ...fome.events, ...serfs.events, ...laborers.events,
    ...especialistas.events, ...escolas.events,
  );

  // F12: o desbloqueio le os eventos do TICK INTEIRO, depois de todos os sistemas — assim
  // nao depende de QUAL sistema concluiu a obra (hoje so o laborer, F11c). Nenhum sistema le
  // `tiposJaConstruidos` (os leitores sao `canPlace`, na fase de comandos, e o seletor do
  // menu, no render), entao a posicao aqui dentro nao muda mais nada: o que ela fixa e que a
  // conclusao do tick `t` vale para os COMANDOS de `t+1`, que e onde o jogador clica.
  // Identidade num tick sem conclusao.
  atual = etapa(registrarConclusoes)(atual, events);

  // K-COMBATE-GRUPO-PERMANENTE: os bandos se acertam no FIM do passo, com as mortes, as conversoes e os soldados novos dele:
  // assim nenhum estado sai do `step` com bando que tem morto, ou com soldado sem bando
  atual = etapa(sistemaDosGrupos)(atual, state, dados, tick);

  // I-COMIDA-AVISO-DA-TROPA-COM-FOME: a tropa com fome avisa o dono (e o lembrete enquanto dura)
  const aviso = avisosDaTropaComFome(atual, tick, dados);
  events.push(...aviso.eventos);

  // I-CLIMA-ESTACAO: a estacao mudou neste tick (funcao do tick, sem estado)
  const mudouAEstacao = eventoDaEstacao(tick, dados);
  if (mudouAEstacao !== null) events.push(mudouAEstacao);

  // C-IA-03b: o peacetime acaba neste tick
  if (atual.pazAteTick !== undefined && tick === atual.pazAteTick) events.push({ type: 'peace-ended' });

  // F34: o fim da escaramuca, conferido no estado do FIM do tick e gravado uma vez so
  if (atual.partida === undefined) {
    const fim = resultadoDaPartida(atual, dados, tick);
    if (fim !== null) {
      atual = { ...atual, partida: { fim, tick } };
      events.push({ type: 'match-ended', fim });
    }
  }

  const novo: GameState = {
    tick,
    rng: atual.rng,
    events,
    predios: atual.predios,
    unidades: atual.unidades,
    proximoId: atual.proximoId,
    tiposJaConstruidos: atual.tiposJaConstruidos,
    estradas: atual.estradas,
    estradasPlanejadas: atual.estradasPlanejadas,
    // F18g: a pedra parada no canteiro. Muda na entrega do serf e no assentamento
    // do laborer (os dois dentro dos sistemas) e na borracha (comando); aqui so
    // atravessa, como o canteiro.
    pedraNoCanteiro: atual.pedraNoCanteiro,
    // F18h: o canteiro do campo. Ele muda em `PlowField` (comando) e na aradura
    // (sistema dos laborers); aqui so atravessa, como o da estrada.
    camposPlanejados: atual.camposPlanejados,
    // J-SAVE-LADO-DO-COMANDO: os lados humanos atravessam; o dono do tile so quando ha algum de outro lado
    ladosHumanos: atual.ladosHumanos,
    ...(atual.desistiram === undefined ? {} : { desistiram: atual.desistiram }),
    ...(atual.donoDoTile === undefined ? {} : { donoDoTile: atual.donoDoTile }),
    ...(atual.times === undefined ? {} : { times: atual.times }),
    ...(atual.nevoaSeparada === undefined ? {} : { nevoaSeparada: atual.nevoaSeparada }),
    jobs: atual.jobs,
    ...(atual.grupos === undefined ? {} : { grupos: atual.grupos }),
    treino: atual.treino,
    // F-T2a: a colheita ja aconteceu dentro dos sistemas (quem colhe e o
    // especialista, em `especialistas.ts`). O que sobra aqui e o regime
    // `porTempo`, que nao tem dono — e do mapa, nao de um predio. Identidade em
    // todo tick que nao e multiplo do periodo, e em todo dado sem tipo `porTempo`
    // (que e o dado de hoje).
    recursos: regenerar(atual.recursos, tick, dados),
    // F28-IA: so atravessa quando existe — estado sem IA nao ganha o campo
    ...(atual.ia === undefined ? {} : { ia: atual.ia }),
    ...(atual.partida === undefined ? {} : { partida: atual.partida }),
    // C-IA-03b: o fim do peacetime, so na escaramuca
    ...(atual.pazAteTick === undefined ? {} : { pazAteTick: atual.pazAteTick }),
    // I-TERRENO-FASE-NA-SIM: a fase da campanha, quando a partida e uma
    ...(atual.fase === undefined ? {} : { fase: atual.fase }),
    // I-COMIDA-AVISO-DA-TROPA-COM-FOME: o tick do ultimo aviso por lado, so enquanto ha tropa com fome
    ...(aviso.registro === undefined ? {} : { avisoDaTropaComFome: aviso.registro }),
    // C2: os projeteis no ar, so quando ha algum voando
    ...(atual.projeteis === undefined ? {} : { projeteis: atual.projeteis }),
    // D-TRANSPORTE-02a: o limite do menu de distribuicao, so quando o jogador mudou algum
    ...(atual.distribuicao === undefined ? {} : { distribuicao: atual.distribuicao }),
    // F-TERRENO-NEVOA-DESCOBERTO: so um comando nao o toca; a nevoa liga os bits logo abaixo
    ...(atual.descoberto === undefined ? {} : { descoberto: atual.descoberto }),
  };
  // F-TERRENO-NEVOA-DESCOBERTO: a visao anda do estado de entrada para o de saida, mexendo so
  // em quem mudou, e o tile que acendeu vira descoberto (sim/nevoa.ts)
  return etapa(avancarNevoa)(state, novo, dados);
}
