// sonda: que ordem de obra faz as 28 mercadorias. node vila-planos.mjs <raiz do clone> <saida.txt>
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [raiz, saida] = process.argv.slice(2);
const { abrirSim } = await import(pathToFileURL(`${raiz}/tools/sertao/foto.mjs`).href);
const fonte = readFileSync(`${raiz}/tools/sertao/cadeias.mjs`, 'utf8');
const PLANO = new Function(`return ${fonte.slice(fonte.indexOf('const PLANO = ') + 14, fonte.indexOf('\n};', fonte.indexOf('const PLANO = ')) + 2)}`)();
const sim = await abrirSim();
const { gameData } = await sim.carregar('/src/sim/data/index.ts');
const { step } = await sim.carregar('/src/sim/tick.ts');
const { estadoNovo } = await sim.carregar('/src/escolha-da-partida.ts');
const { ordensDaVila, lembrancaNova } = await sim.carregar('/tests/helpers/jogador-da-vila.ts');
writeFileSync(saida, ''); const diz = (t) => appendFileSync(saida, `${t}\n`);
const conta = (l) => { const o = {}; for (const k of l) o[k] = (o[k] ?? 0) + 1; return JSON.stringify(o).replaceAll('"', ''); };

const tres = ['quarry', 'woodcutters', 'sawmill'];
const resto = PLANO.obras.filter((x) => !tres.includes(x));
const VEIO = { gold_mine: 1, coal_mine: 1, iron_mine: 1, fishermans: 1 };
const com = (obras, n, mais = {}) => ({ ...PLANO, obras, obrasDeUmaVez: n, veioMinimo: VEIO, ...mais });
const CASOS = {
  'C 2 pedreiras e 2 lenhadores, uma obra': com(['quarry', 'woodcutters', 'sawmill', 'quarry', 'woodcutters', ...resto], 1),
  'D o mesmo, duas obras': com(['quarry', 'woodcutters', 'sawmill', 'quarry', 'woodcutters', ...resto], 2),
  'E 3 pedreiras e 3 lenhadores, uma obra': com(['quarry', 'woodcutters', 'sawmill', 'quarry', 'woodcutters', 'quarry', 'woodcutters', ...resto], 1),
  'F 3 e 3, duas obras': com(['quarry', 'woodcutters', 'sawmill', 'quarry', 'woodcutters', 'quarry', 'woodcutters', ...resto], 2),
};
const todas = gameData.economia.mercadorias;
for (const [nome, plano] of Object.entries(CASOS)) {
  let s = estadoNovo({ modo: 'livre' }); const lembra = lembrancaNova(); const fez = {}; const primeiro = {}; const prontos = []; const plantas = []; const recusas = {};
  while (s.tick < 40000 && !(todas.every((m) => fez[m] > 1) && prontos.length >= plano.obras.length)) {
    const ordens = ordensDaVila(s, gameData, plano, lembra).map((c) => ({ ...c, lado: 0 }));
    s = step(s, ordens, gameData);
    for (const o of ordens) if (o.type === 'PlaceBlueprint') plantas.push(`${o.buildingId}@${s.tick}(${o.gx},${o.gy})`);
    for (const e of s.events) {
      if (e.type === 'goods-produced') { fez[e.mercadoria] = (fez[e.mercadoria] ?? 0) + e.quantidade; primeiro[e.mercadoria] ??= s.tick; }
      if (e.type === 'building-completed') prontos.push(`${e.tipo}@${s.tick}`);
      if (e.type === 'command-rejected') recusas[`${e.command}:${e.motivo}`] = (recusas[`${e.command}:${e.motivo}`] ?? 0) + 1;
    }
  }
  const ps = s.predios.ordem.map((id) => s.predios.porId[id]); const us = s.unidades.ordem.map((id) => s.unidades.porId[id]);
  const a = ps.find((p) => p.tipo === 'storehouse').estoque; const tem = (m) => (a.entrada[m] ?? 0) + (a.saida[m] ?? 0);
  diz(`== ${nome}: parou em ${s.tick}, ${prontos.length} de ${plano.obras.length} casas, ${todas.filter((m) => fez[m] > 0).length} de ${todas.length} mercadorias, ${us.length} pessoas`);
  diz(` nunca feitas: ${todas.filter((m) => !(fez[m] > 0)).join(' ') || 'nenhuma'} | recusas ${JSON.stringify(recusas)}`);
  diz(` prontos: ${prontos.join(' ')}`); diz(` plantas: ${plantas.join(' ')}`); diz(` primeiro: ${JSON.stringify(primeiro).replaceAll('"', '')}`); diz(` fez: ${JSON.stringify(fez).replaceAll('"', '')}`);
  diz(` armazem: pedra ${tem('stone')} tabua ${tem('timber')} tora ${tem('tree_trunk')} ouro ${tem('gold')} | gente ${conta(us.map((u) => `${u.tipo}/${u.fsm}`))}`);
}
await sim.fechar();
