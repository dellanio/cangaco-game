// sonda: por que a vila das cadeias para. node vila-cadeias.mjs <raiz do clone> <saida.txt>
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
const antes = (o) => ['quarry', 'woodcutters', 'sawmill', ...o.filter((x) => !['quarry', 'woodcutters', 'sawmill'].includes(x))];
const CASOS = {
  'A plano como esta': [PLANO, 8000],
  'B pedreira primeiro, uma obra por vez': [{ ...PLANO, obras: antes(PLANO.obras), obrasDeUmaVez: 1 }, 30000],
};
for (const [nome, [plano, teto]] of Object.entries(CASOS)) {
  let s = estadoNovo({ modo: 'livre' }); const lembra = lembrancaNova(); const fez = {}; const prontos = [];
  diz(`== ${nome}`);
  while (s.tick < teto) {
    const ordens = ordensDaVila(s, gameData, plano, lembra).map((c) => ({ ...c, lado: 0 }));
    s = step(s, ordens, gameData);
    for (const o of ordens) if (o.type === 'PlaceBlueprint') diz(`  ${s.tick} planta ${o.buildingId} em ${o.gx},${o.gy}, rua de ${ordens.find((x) => x.type === 'PlaceRoad')?.tiles.length ?? 0}`);
    for (const e of s.events) { if (e.type === 'goods-produced') fez[e.mercadoria] = (fez[e.mercadoria] ?? 0) + e.quantidade; if (e.type === 'building-completed') prontos.push(`${e.tipo}@${s.tick}`); if (e.type === 'command-rejected') diz(`  ${s.tick} recusa ${e.command}: ${e.motivo}`); }
    if (s.tick % (teto > 10000 ? 3000 : 1000) !== 0) continue;
    const ps = s.predios.ordem.map((id) => s.predios.porId[id]); const us = s.unidades.ordem.map((id) => s.unidades.porId[id]);
    const a = ps.find((p) => p.tipo === 'storehouse').estoque; const tem = (m) => (a.entrada[m] ?? 0) + (a.saida[m] ?? 0);
    diz(` t${s.tick} armazem pedra ${tem('stone')} tabua ${tem('timber')} tora ${tem('tree_trunk')} ouro ${tem('gold')} | ruas ${Object.keys(s.estradas).length} planejadas ${Object.keys(s.estradasPlanejadas).length} canteiro ${JSON.stringify(s.pedraNoCanteiro ?? {}).length > 2 ? Object.keys(s.pedraNoCanteiro).length : 0}`);
    diz(`    obras: ${ps.filter((p) => p.estado !== 'completo').map((p) => `${p.tipo} ${p.estado} hp${p.hp} ${JSON.stringify(p.obra ?? null)}`).join(' ; ') || 'nenhuma'}`);
    diz(`    gente: ${conta(us.map((u) => `${u.tipo}/${u.fsm}`))}`);
    diz(`    tarefas: ${conta(Object.values(s.jobs.tarefas.porId).map((t) => `${t.tipo}:${t.mercadoria ?? ''}:${t.estado}`))}`);
    diz(`    fez: ${JSON.stringify(fez).replaceAll('"', '')}`);
  }
  diz(` prontos: ${prontos.join(' ')}`);
}
await sim.fechar();
