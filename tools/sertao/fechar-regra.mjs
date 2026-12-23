// K-ENTREGA-FECHAMENTO-RETOMAVEL — a regra pura de refazer um fechamento: o que roda de novo, quando recusa e o que fica guardado. Nao le
// disco nem git. O criterio do fechamento nao mora aqui: e o de `placar-regra.mjs`, codigo 0 nos seis comandos, no HEAD atual e limpo.
import { COMANDOS_DO_FECHAMENTO } from './placar-regra.mjs';

/** Depois de reprovar tantas vezes no mesmo HEAD, a causa nao e tranco da maquina. */
export const TETO_DE_REPROVACOES = 3;
const LETRAS_DO_MOTIVO = 20;
/** A suite longa e o ultimo teste do fechamento (§8 do prompt), e o selo e dela: os dois sempre rodam depois do que foi refeito. */
const SEMPRE_NO_FIM = ['npm run test:longo', 'npm run selo:longo'];

const aLinhaDe = (registro, comando) => registro.comandos.find((c) => c.comando === comando);

/** O que a retomada roda, na ordem do fechamento: `{ comandos }`, ou `{ recusa }` com o porque. */
export function oQueRefazer(registro, { commit, arvoreLimpa, motivo }) {
  if (registro === null) return { recusa: 'sem registro de um fechamento anterior: rode sem --refazer' };
  if (registro.commit !== commit) return { recusa: `o registro e do commit ${registro.commit.slice(0, 8)}, e o HEAD e outro: o fechamento recomeca inteiro` };
  if (!arvoreLimpa) return { recusa: 'a arvore nao esta limpa' };
  if (!registro.arvoreLimpa) return { recusa: 'a arvore nao ficou limpa na corrida anterior: o fechamento recomeca inteiro' };
  if ((motivo ?? '').trim().length < LETRAS_DO_MOTIVO) return { recusa: `escreva a causa em --motivo "...", com ${LETRAS_DO_MOTIVO} letras ou mais` };
  const faltam = COMANDOS_DO_FECHAMENTO.filter((c) => aLinhaDe(registro, c)?.saida !== 0);
  if (faltam.length === 0) return { recusa: 'nada a refazer: os seis comandos sairam com codigo 0' };
  for (const comando of faltam) {
    const reprovou = [aLinhaDe(registro, comando), ...(registro.tentativas ?? []).filter((t) => t.comando === comando)].filter((l) => l !== undefined).length;
    if (reprovou >= TETO_DE_REPROVACOES) return { recusa: `${comando} ja reprovou ${reprovou} vezes neste HEAD: investigue a causa e conserte` };
  }
  return { comandos: COMANDOS_DO_FECHAMENTO.filter((c) => faltam.includes(c) || SEMPRE_NO_FIM.includes(c)) };
}

/** O registro com a linha nova no lugar dela. A anterior, se reprovou, vai para `tentativas` com o motivo de refazer. */
export function comLinha(registro, linha, motivo) {
  const anterior = aLinhaDe(registro, linha.comando);
  const outras = registro.comandos.filter((c) => c.comando !== linha.comando);
  const naOrdem = (a, b) => COMANDOS_DO_FECHAMENTO.indexOf(a.comando) - COMANDOS_DO_FECHAMENTO.indexOf(b.comando);
  const tentativas = [...(registro.tentativas ?? []), ...(anterior === undefined || anterior.saida === 0 ? [] : [{ ...anterior, motivo }])];
  return { ...registro, comandos: [...outras, linha].sort(naOrdem), ...(tentativas.length === 0 ? {} : { tentativas }) };
}
