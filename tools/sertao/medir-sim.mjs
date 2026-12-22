// K-ENTREGA-BASE-DE-MEDIDAS e K-MOVIMENTO-INDICE-POR-TILE — a simulacao isolada: custo por passo e hash do estado.
//   node tools/sertao/medir-sim.mjs --saida <arquivo.json> [--raiz <pasta do projeto>] [--casos a,b] [--passos 300] [--perfil]
//                                   [--comparar <arquivo>] [--hashes <arquivo>]
// Roda os mesmos cenarios em qualquer arvore (`--raiz`), para comparar a base com a mudanca. O hash e a prova (tem de sair
// igual); o tempo e evidencia da corrida, nunca assercao (CLAUDE.md §8). `--comparar <arquivo>` confere os hashes e sai 1
// no primeiro diferente.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Session } from 'node:inspector/promises';
import { cpus, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createServer } from 'vite';
import { AQUECIMENTO, A_CADA, FASE, criarCenarios } from './cenarios-sim.mjs';

const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const raiz = resolve(opcao('--raiz', '.'));
const passos = Number(opcao('--passos', '300'));

const servidor = await createServer({
  root: raiz, configFile: false, cacheDir: join(tmpdir(), 'pianco-medir-sim'), optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error',
});
const carregar = (m) => servidor.ssrLoadModule(m);
const { dadosDaFase, criarFase } = await carregar('/src/sim/fase.ts');
const { step } = await carregar('/src/sim/tick.ts');
const { hashDoEstado } = await carregar('/src/sim/hash-do-estado.ts');
const { tileAndavel } = await carregar('/src/sim/pathfinding.ts');
const { reproduzir } = await carregar('/src/gravacao.ts');
const dados = dadosDaFase(FASE);

const cenarios = criarCenarios({ criarFase, tileAndavel, dados });
const gravacao = (arquivo) => ({ gravacao: arquivo });

const CASOS = {
  ...cenarios,
  'gravacao-combate': gravacao('tests/fixtures/gravacao-combate-20min.json'),
  'gravacao-solo': gravacao('tests/fixtures/gravacao-solo-referencia.json'),
};

const quantil = (ordenado, q) => ordenado[Math.min(ordenado.length - 1, Math.floor(q * ordenado.length))];
const arredondar = (n) => Number(n.toFixed(3));

function rodarCenario(montar) {
  const { estado, comandos } = montar();
  let s = estado;
  const hashes = [[0, hashDoEstado(s)]];
  const tempos = [];
  for (let i = 1; i <= AQUECIMENTO + passos; i += 1) {
    const cs = comandos(i);
    const t = process.hrtime.bigint();
    s = step(s, cs, dados);
    if (i > AQUECIMENTO) tempos.push(Number(process.hrtime.bigint() - t) / 1e6);
    if (i % A_CADA === 0) hashes.push([i, hashDoEstado(s)]);
  }
  hashes.push([AQUECIMENTO + passos, hashDoEstado(s)]);
  tempos.sort((a, b) => a - b);
  return {
    unidadesNoInicio: estado.unidades.ordem.length, unidadesNoFim: s.unidades.ordem.length, passos: tempos.length,
    msPorPasso: { mediana: arredondar(quantil(tempos, 0.5)), p95: arredondar(quantil(tempos, 0.95)), maximo: arredondar(tempos.at(-1)) },
    hashes,
  };
}

function rodarGravacao(arquivo) {
  const g = JSON.parse(readFileSync(resolve(raiz, arquivo), 'utf8'));
  const ate = Math.min(12_000, Math.max(...g.entradas.map((e) => e.tick)) + 500);
  const hashes = [];
  const t = process.hrtime.bigint();
  reproduzir(g, { ateTick: ate, aCadaTicks: 500, aoCheckpoint: (tick, hash) => hashes.push([tick, hash]) });
  return { passos: ate, segundos: arredondar(Number(process.hrtime.bigint() - t) / 1e9), hashes };
}

const pedidos = opcao('--casos', Object.keys(CASOS).join(',')).split(',');
const perfil = args.includes('--perfil');
const resultado = { raiz: args.includes('--raiz') ? 'arvore indicada' : 'arvore atual', fase: FASE, node: process.version, cpu: cpus()[0].model.trim(), casos: {} };
for (const nome of pedidos) {
  const caso = CASOS[nome];
  if (caso === undefined) throw new Error(`medir-sim: caso desconhecido ${nome}`);
  const sessao = perfil ? new Session() : null;
  if (sessao !== null) { sessao.connect(); await sessao.post('Profiler.enable'); await sessao.post('Profiler.start'); }
  const r = typeof caso === 'function' ? rodarCenario(caso) : rodarGravacao(caso.gravacao);
  if (sessao !== null) {
    const { profile } = await sessao.post('Profiler.stop');
    const nos = new Map(profile.nodes.map((n) => [n.id, n]));
    const proprio = new Map();
    profile.samples.forEach((id, i) => {
      const f = nos.get(id).callFrame;
      const k = `${f.functionName || '(anonima)'} ${f.url.split('/').slice(-2).join('/')}:${f.lineNumber + 1}`;
      proprio.set(k, (proprio.get(k) ?? 0) + profile.timeDeltas[i]);
    });
    const total = [...proprio.values()].reduce((a, b) => a + b, 0);
    r.perfil = [...proprio].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${((100 * v) / total).toFixed(1)}% ${k}`);
    sessao.disconnect();
  }
  resultado.casos[nome] = r;
  const m = r.msPorPasso;
  console.log(`${nome}: ${m === undefined ? `${r.passos} passos em ${r.segundos} s` : `mediana ${m.mediana} ms, p95 ${m.p95} ms, ${r.unidadesNoInicio} -> ${r.unidadesNoFim} unidades`}, hash final ${r.hashes.at(-1)[1]}`);
  if (r.perfil !== undefined) for (const linha of r.perfil) console.log('   ', linha);
}
await servidor.close();

const saida = opcao('--saida', null);
if (saida !== null) { mkdirSync(dirname(resolve(saida)), { recursive: true }); writeFileSync(saida, `${JSON.stringify(resultado, null, 1)}\n`); }

// so os hashes, para o teste permanente (`tests/fixtures/hashes-da-base-b0.json`)
const soHashes = opcao('--hashes', null);
if (soHashes !== null) {
  const linhas = pedidos.map((nome) => `  ${JSON.stringify(nome)}: ${JSON.stringify(resultado.casos[nome].hashes)}`);
  writeFileSync(soHashes, `{ "casos": {\n${linhas.join(',\n')}\n} }\n`);
}

const referencia = opcao('--comparar', null);
if (referencia !== null) {
  const base = JSON.parse(readFileSync(referencia, 'utf8'));
  let diferentes = 0;
  for (const nome of pedidos) {
    const a = base.casos[nome]?.hashes;
    const b = resultado.casos[nome].hashes;
    const i = a === undefined ? 0 : b.findIndex(([t, h], j) => a[j]?.[0] !== t || a[j]?.[1] !== h);
    const igual = a !== undefined && a.length === b.length && i < 0;
    if (!igual) diferentes += 1;
    console.log(`${nome}: ${igual ? `${b.length} hashes identicos` : `DIFERENTE a partir do passo ${b[Math.max(0, i)]?.[0] ?? '?'}`}`);
  }
  process.exitCode = diferentes === 0 ? 0 : 1;
}
