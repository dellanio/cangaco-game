exec(open('../edita-lado.py').read().split("ed('src/ui/alertas.ts'")[0])
ed('src/ui/aviso-de-ordem.ts',[
 ("import type { GameEvent, GameState } from '../sim/state';","import { LADO_DO_JOGADOR } from '../sim/state';\nimport type { GameEvent, GameState } from '../sim/state';"),
 ("export function montarAvisoDeOrdem(): AvisoDeOrdem {","export function montarAvisoDeOrdem(lado: number = LADO_DO_JOGADOR): AvisoDeOrdem {"),
 ("temaSertao.ordem.encomendaCumprida, nomeDoTipo);","temaSertao.ordem.encomendaCumprida, nomeDoTipo, lado);")])
ed('src/render/som.ts',[
 ("/** Onde o evento acontece: uma unidade,","""/** K-TELA-LADO-LOCAL — o evento como quem ouve o entende: a tabela chama de 0 o lado da pagina, e o fim da partida e o do lado dela. */
function paraQuemOuve(e: GameEvent, estado: GameState, lado: number): GameEvent {
  if (e.type === 'troop-hungry') return { ...e, lado: e.lado === lado ? LADO_DO_JOGADOR : -1 };
  if (e.type === 'match-ended' && lado !== estado.ladosHumanos[0] && estado.ladosHumanos.includes(lado)) {
    return { ...e, fim: resultadoDaPartida(estado, lado) === 'perdeu' ? 'derrota' : 'vitoria' };
  }
  return e;
}

/** Onde o evento acontece: uma unidade,"""),
 ("    const id = idDoSom(e, tabela);\n    if (id === null) continue;\n    if (e.type === 'command-rejected'","    const id = idDoSom(paraQuemOuve(e, depois, lado), tabela);\n    if (id === null) continue;\n    if (e.type === 'command-rejected'"),
 ("import { LADO_DO_JOGADOR } from '../sim/state';","import { LADO_DO_JOGADOR } from '../sim/state';\nimport { resultadoDaPartida } from '../sim/partida';")])
