// K-ENTREGA-CAMPANHA-PELA-INTERFACE, aceite 4 — quando o robo da campanha fotografa o meio da partida.
/** Antes disto a partida ainda e abertura: o placar declara o mesmo minimo em casos.json. */
export const MEIO_DE = 300;

/** O plano que nunca sai de casa: a fase se vence segurando a vila. O plano que so tem tropa (`robo`) sai desde o comeco. */
export const soDefende = (vencer) => !('robo' in vencer) && vencer.atacarCom === null && vencer.atacarAte === null;

/** Quem ataca e fotografado quando a tropa sai; quem so defende, quando a tropa recebe a primeira ordem contra o inimigo. */
export function horaDoMeio({ passo, saiu, defende, mandouAtacar }) {
  return passo > MEIO_DE && (defende ? mandouAtacar : saiu);
}
