// K-ENTREGA-DESEMPENHO-NAS-DUAS-PLACAS — as cenas que se medem na tela, prontas: as ordens dos DOIS lados ja foram dadas pela
// simulacao, no Node, e a cena comeca onde a luta ja pegou e ainda dura a corrida inteira. A pagina so continua dali.
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';
import { criarCenarios, FASE } from './cenarios-sim.mjs';

/** Quem esta na briga: bate, atira, sitia ou investe. Ir ate o inimigo ainda nao e lutar. */
export const NA_BRIGA = ['lutando', 'atirando', 'atacando', 'em_carga'];
/** A fracao minima da tropa viva que tem de estar na briga em toda a corrida. */
export const BRIGA_MINIMA = 0.25;

/**
 * caso -> cenario, camera e o que ele promete. `gente` e o minimo de unidades vivas ate o fim da corrida; `briga` diz se a cena e
 * combate; `parada` congela a simulacao: so o desenho se mede. `vila-120` e a cena do B0, para comparar com ela; a vila que responde pela
 * meta e a `vila-viva-120`: a que o jogador automatico das cadeias montou por ordens, com tudo produzindo.
 */
export const CENAS = {
  'vila-120': { cenario: 'mista-120', camera: { gx: 95, gy: 66 }, gente: 100, briga: false },
  'vila-viva-120': { salvo: 'docs/propostas/evidencias/cadeias/vila.json', camera: { gx: 32, gy: 35 }, gente: 110, briga: false },
  'combate-300': { cenario: 'combate-continuo-300', camera: { gx: 75, gy: 77 }, gente: 300, briga: true, folego: 60 },
  'combate-600': { cenario: 'combate-continuo-600', camera: { gx: 75, gy: 77 }, gente: 600, briga: true, folego: 60 },
  'desenho-1000': { cenario: 'mista-1000', camera: { gx: 95, gy: 85 }, gente: 1000, briga: false, parada: true },
};

/** Os passos que a pagina leva: aquecimento, corrida e uma sobra, na velocidade pedida. */
export const passosDaCorrida = (segundos, aquecimento, velocidade) => Math.ceil((segundos + aquecimento) * 10 * velocidade) + 30;

function contar(s, militar) {
  let tropa = 0; let briga = 0;
  for (const id of s.unidades.ordem) {
    const u = s.unidades.porId[id];
    if (!militar(u.tipo)) continue;
    tropa += 1;
    if (NA_BRIGA.includes(u.fsm)) briga += 1;
  }
  return { gente: s.unidades.ordem.length, tropa, briga };
}

/** O primeiro passo, de `doPasso` em diante, a partir do qual a promessa vale por `passos` seguidos; `null` se nao ha. Puro: recebe so
 *  a serie de contas. */
export function janelaDaCena(serie, { gente, briga }, passos, doPasso = 0) {
  let desde = doPasso;
  for (let i = doPasso; i < serie.length; i += 1) {
    const c = serie[i];
    const vale = c.gente >= gente && (!briga || c.briga >= c.tropa * BRIGA_MINIMA);
    if (!vale) { desde = i + 1; continue; }
    if (i - desde + 1 >= passos) return desde;
  }
  return null;
}

/** Monta as cenas pedidas com os modulos de `raiz`. Cada uma volta com o estado do comeco da janela e as contas dela. */
export async function montarCenas(raiz, casos, passos) {
  const s = await createServer({
    root: raiz, configFile: false, cacheDir: path.join(tmpdir(), 'pianco-cenas-da-medida'), optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: 'custom', logLevel: 'error',
  });
  try {
    const { dadosDaFase, criarFase } = await s.ssrLoadModule('/src/sim/fase.ts');
    const { tileAndavel } = await s.ssrLoadModule('/src/sim/pathfinding.ts');
    const { step } = await s.ssrLoadModule('/src/sim/tick.ts');
    const { classeDaUnidade } = await s.ssrLoadModule('/src/sim/condicao.ts');
    const dados = dadosDaFase(FASE);
    const cenarios = criarCenarios({ criarFase, tileAndavel, dados });
    const militar = (tipo) => classeDaUnidade(tipo, dados) === 'militar';
    const militares = [...dados.unidades.militares.tipos, ...dados.unidades.mercenarios.tipos].map((t) => t.id);
    /** A vila do save, com gente a mais ate 120: um terco de carregadores, o resto tropa em forma. */
    const vilaDoSave = async (cena) => {
      const { carregar } = await s.ssrLoadModule('/src/sim/save.ts');
      const { gameData } = await s.ssrLoadModule('/src/sim/data/index.ts');
      const { condicaoCheiaDoTipo } = await s.ssrLoadModule('/src/sim/condicao.ts');
      const estado = carregar(readFileSync(path.join(raiz, cena.salvo), 'utf8'), gameData);
      delete estado.descoberto;
      const porId = { ...estado.unidades.porId }; const ordem = [...estado.unidades.ordem]; const cheios = new Set(ordem.map((id) => `${porId[id].gx},${porId[id].gy}`));
      let n = estado.proximoId;
      for (let i = 0, posto = 0; ordem.length < 120; i += 1) {
        if (i > 4000) throw new Error('cenas-da-medida: sem chao para a gente da vila');
        const t = { gx: cena.camera.gx - 14 + (i % 29), gy: cena.camera.gy + 4 + Math.floor(i / 29) };
        if (cheios.has(`${t.gx},${t.gy}`) || !tileAndavel(estado, t, 'livre', gameData)) continue;
        const tipo = posto % 3 === 0 ? 'serf' : ['militia', 'bowman', 'pikeman', 'knight'][posto % 4]; posto += 1;
        const id = `u${n}`; n += 1; ordem.push(id);
        porId[id] = { id, lado: 0, tipo, ...t, fsm: 'ocioso', fsmData: {}, condicao: condicaoCheiaDoTipo(tipo, gameData), ...(tipo === 'serf' ? {} : { direcao: 4 }) };
      }
      return { estado: { ...estado, proximoId: n, unidades: { porId, ordem } }, dados: gameData };
    };
    const prontas = {};
    for (const caso of casos.filter((c) => CENAS[c].salvo !== undefined)) {
      const cena = CENAS[caso]; const { estado: vila, dados: daVila } = await vilaDoSave(cena);
      const contas = [contar(vila, militar)]; let atual = vila;
      for (let i = 0; i < passos; i += 1) { atual = step(atual, [], daVila); contas.push(contar(atual, militar)); }
      if (contas.some((c) => c.gente < cena.gente)) throw new Error(`cenas-da-medida: ${caso} fica com menos de ${cena.gente} pessoas`);
      prontas[caso] = { cena, estado: vila, militares, comeco: vila.tick, contas };
    }
    return Object.fromEntries(casos.map((caso) => {
      if (prontas[caso] !== undefined) return [caso, prontas[caso]];
      const cena = CENAS[caso];
      const { estado: inicial, comandos, ordemAte = 0 } = cenarios[cena.cenario]();
      delete inicial.descoberto;
      if (cena.parada === true) {
        const estado = step(inicial, [], dados);
        return [caso, { cena, estado, militares, comeco: estado.tick, contas: [contar(estado, militar)] }];
      }
      const teto = passos + 900;
      const estados = [inicial]; const serie = [contar(inicial, militar)];
      let atual = inicial;
      for (let i = 0; i < teto; i += 1) {
        atual = step(atual, comandos(atual.tick), dados);
        // so os primeiros 900 podem ser comeco: guardar todos seguraria a partida inteira na memoria
        if (estados.length < 900) estados.push(atual);
        serie.push(contar(atual, militar));
        // depois da ultima ordem: a pagina nao tem quem mande no outro lado
        const de = janelaDaCena(serie, cena, passos, ordemAte + 2);
        if (de !== null && de < estados.length) return [caso, { cena, estado: estados[de], militares, comeco: estados[de].tick, contas: serie.slice(de) }];
      }
      const melhor = serie.reduce((m, c) => (c.briga > m.briga ? c : m), serie[0]);
      throw new Error(`cenas-da-medida: ${caso} nao cumpre o que promete por ${passos} passos (maior briga: ${JSON.stringify(melhor)}; fim: ${JSON.stringify(serie.at(-1))})`);
    }));
  } finally { await s.close(); }
}
