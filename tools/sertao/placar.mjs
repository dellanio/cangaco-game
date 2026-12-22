// K-ENTREGA-PLACAR — `node tools/sertao/placar.mjs [--final]`: mostra o progresso e, com `--final`, exige tudo.
import { existsSync, readdirSync } from 'node:fs';
import { ACEITES, conferirPlacar, conjuntosEsperados } from './placar-regra.mjs';
import { CASOS, FECHAMENTO, PLACAR, contextoReal, lerJson } from './arquivos.mjs';

const final = process.argv.includes('--final');
const placar = lerJson(PLACAR);
const fases = readdirSync('data/campanha').filter((n) => /^fase-\d+.*\.json$/.test(n)).sort().map((n) => lerJson(`data/campanha/${n}`));
const esperados = conjuntosEsperados({ buildings: lerJson('data/buildings.json'), units: lerJson('data/units.json'), economy: lerJson('data/economy.json'), fases });
const contexto = contextoReal();
const { grupos, erros, faltas } = conferirPlacar({
  placar, casos: lerJson(CASOS).casos, esperados, contexto,
  fechamento: existsSync(FECHAMENTO) ? lerJson(FECHAMENTO) : null,
});

console.log(`placar da reconstrucao · HEAD ${contexto.head.slice(0, 8)} · arvore ${contexto.arvoreLimpa ? 'limpa' : 'com mudancas'}`);
for (const g of ['predios', 'unidades', 'mercadorias', 'batalha', 'fases']) console.log(`  ${g.padEnd(12)} ${grupos[g].cumpridos.length}/${grupos[g].total}`);
for (const [bloco, ids] of Object.entries(ACEITES)) {
  const feitos = ids.filter((id) => grupos.aceites.cumpridos.includes(id));
  console.log(`  ${bloco} aceites   ${feitos.length}/${ids.length}${feitos.length === ids.length ? '' : `  falta: ${ids.filter((i) => !feitos.includes(i)).join(', ')}`}`);
}
console.log('  fora do aceite tecnico:');
for (const v of placar.validacaoHumana) console.log(`    pessoas: ${v.id} — ${v.situacao}`);
for (const m of placar.metasDeEsforco) console.log(`    esforco: ${m.id} — ${m.situacao}`);
console.log(`    envio: ${placar.envio.branch} — ${placar.envio.ultimoSha ?? 'nada enviado'}`);
for (const e of erros) console.log(`ERRO  ${e}`);
if (final) for (const f of faltas) console.log(`FALTA ${f}`);
else if (faltas.length > 0) console.log(`  ${faltas.length} pendencias (use --final para listar)`);
process.exit(erros.length > 0 || (final && faltas.length > 0) ? 1 : 0);
