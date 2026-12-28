// K-TELA-LOTE-UNICO (aceite 3) — quanto o desenho aloca por ator. A mesma cena com 100 e com 1.000 unidades em marcha na tela,
// amostrada pelo perfil de memoria do navegador, contando tambem o que o coletor ja levou. A pagina vem sem empacotar para a
// conta sair por arquivo: `src/three/sertao/` de um lado, a simulacao do outro.
//   node tools/sertao/alocacao.mjs --saida <arquivo.json> [--atores 100,1000] [--segundos 12]
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { argumentosDaConexao } from '../_conexao-local.js';
import { createServer } from 'vite';
import { arvoreLimpaSalvo } from './arvore-limpa.mjs';
import { servidorProprio } from './servidor-proprio.mjs';
import { lerPlaca, RAIZ } from './navegador.mjs';

const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const atores = opcao('--atores', '100,1000').split(',').map(Number);
const segundos = Number(opcao('--segundos', '12'));
const PORTA = 5445;
const INTERVALO = 2048;
/** Bytes por ator e por quadro que ainda contam como nenhum: abaixo disso e ruido da amostra. */
export const TETO_POR_ATOR = 16;

/** Soma o perfil por dono. Funcao nativa (crescer lista, juntar texto) conta para quem a chamou. */
export function somarPerfil(raiz) {
  const soma = { quadro: 0, passo: 0, telaOutros: 0, sim: 0, resto: 0 };
  const topo = new Map();
  const andar = (no, dono, fase) => {
    const { url, functionName, lineNumber } = no.callFrame;
    const daTela = url.includes('/src/three/sertao/');
    const quem = daTela ? 'tela' : url.includes('/src/sim/') ? 'sim' : url === '' ? dono : 'resto';
    const agora = daTela && functionName === 'sincronizar' ? 'passo' : daTela && ['desenhar', 'enquadrar', 'quadro', 'emitir'].includes(functionName) && fase !== 'passo' ? 'quadro' : fase;
    const chave = quem === 'tela' ? (agora === 'passo' ? 'passo' : agora === 'quadro' ? 'quadro' : 'telaOutros') : quem;
    soma[chave] += no.selfSize;
    if (quem === 'tela' && no.selfSize > 0) {
      const onde = `${chave} ${url.replace(/^.*\/src\//, 'src/').replace(/\?.*$/, '')}:${String(lineNumber + 1)} ${functionName}`;
      topo.set(onde, (topo.get(onde) ?? 0) + no.selfSize);
    }
    for (const f of no.children) andar(f, quem, agora);
  };
  andar(raiz, 'resto', null);
  return { soma, topo: [...topo].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([onde, bytes]) => ({ onde, bytes })) };
}

async function medir() {
  const servidor = await createServer(servidorProprio('alocacao', { configFile: path.join(RAIZ, 'vite.sertao.config.mts'), logLevel: 'error', server: { port: PORTA, strictPort: true, open: false, hmr: false, watch: null } }));
  await servidor.listen();
  const navegador = await chromium.launch({ args: [...argumentosDaConexao(), '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
  const linhas = []; const erros = [];
  try {
    for (const n of atores) {
      const aba = await navegador.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      aba.on('pageerror', (e) => erros.push(String(e)));
      aba.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
      await aba.goto(`http://localhost:${PORTA}/sertao.html?recorte&pausado`, { timeout: 120_000 });
      await aba.waitForFunction(() => window.__cangaco?.pronto === true, null, { timeout: 120_000 });
      const cena = await aba.evaluate(async (quantos) => {
        const { step } = await import('/src/sim/tick.ts');
        const { tileAndavel } = await import('/src/sim/pathfinding.ts');
        const j = window.__sertao;
        const s = j.estado();
        const meio = { gx: 48, gy: 42 };
        const base = s.unidades.porId[s.unidades.ordem.find((id) => s.unidades.porId[id].tipo === 'militia')];
        const TIPOS = ['militia', 'bowman', 'axe_fighter', 'knight', 'pikeman', 'serf', 'laborer', 'farmer'];
        const porId = {}; const ordem = []; let k = s.proximoId;
        for (let i = 0; ordem.length < quantos && i < 4000; i += 1) {
          const u = { gx: meio.gx - 36 + (i % 72), gy: meio.gy - 22 + ((i * 7) % 44) };
          if (!tileAndavel(s, u, 'livre')) continue;
          const id = `u${String(k)}`; k += 1;
          porId[id] = { ...base, id, tipo: TIPOS[i % TIPOS.length], lado: 0, ...u, direcao: i % 8, fsm: 'ocioso', fsmData: {} }; ordem.push(id);
        }
        const novo = { ...s, unidades: { porId, ordem }, grupos: undefined, proximoId: k };
        delete novo.descoberto; delete novo.grupos;
        j.substituir(step(novo, []));
        j.palco.definirZoom(22); j.palco.centrarEm(meio);
        for (let lote = 0; lote < ordem.length; lote += 40) j.enviar({ type: 'MoveUnits', unidades: ordem.slice(lote, lote + 40).filter((id) => !['serf', 'laborer', 'farmer'].includes(porId[id].tipo)), destino: { gx: meio.gx + ((lote / 40) % 9) * 4 - 16, gy: meio.gy + 12 }, direcao: 4 });
        j.laco.retomar();
        return { unidades: ordem.length };
      }, n);
      await aba.waitForTimeout(5000);
      const cdp = await aba.context().newCDPSession(aba);
      await cdp.send('HeapProfiler.enable');
      const antes = await aba.evaluate(() => ({ quadros: window.__sertao.palco.medidas.quadros, tick: window.__sertao.estado().tick, naTela: window.__sertao.palco.mundo.gente.vivos.size }));
      await cdp.send('HeapProfiler.startSampling', { samplingInterval: INTERVALO, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
      await aba.waitForTimeout(segundos * 1000);
      const { profile } = await cdp.send('HeapProfiler.stopSampling');
      const depois = await aba.evaluate(() => ({ quadros: window.__sertao.palco.medidas.quadros, tick: window.__sertao.estado().tick }));
      const quadros = depois.quadros - antes.quadros; const passos = depois.tick - antes.tick;
      const { soma, topo } = somarPerfil(profile.head);
      linhas.push({ atores: cena.unidades, naTela: antes.naTela, quadros, passos, gpu: await lerPlaca(aba), bytes: soma, porQuadro: Math.round(soma.quadro / quadros), porPasso: Math.round(soma.passo / Math.max(1, passos)), topo });
      console.log(JSON.stringify({ ...linhas.at(-1), topo: topo.slice(0, 6) }));
      await aba.close();
    }
  } finally { await navegador.close(); await servidor.close(); }
  const [a, b] = [linhas[0], linhas.at(-1)];
  const porAtorPorQuadro = Number(((b.porQuadro - a.porQuadro) / (b.naTela - a.naTela)).toFixed(2));
  const saida = opcao('--saida', 'test-output/alocacao.json');
  mkdirSync(path.dirname(saida), { recursive: true });
  const arvoreLimpa = arvoreLimpaSalvo(RAIZ, saida);
  writeFileSync(saida, `${JSON.stringify({ commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: RAIZ, encoding: 'utf8' }).trim(), arvoreLimpa, segundos, tetoPorAtor: TETO_POR_ATOR, porAtorPorQuadro, passou: porAtorPorQuadro < TETO_POR_ATOR && erros.length === 0, erros, linhas }, null, 2)}\n`);
  console.log(`por ator e por quadro: ${String(porAtorPorQuadro)} bytes (teto ${String(TETO_POR_ATOR)})`);
  if (porAtorPorQuadro >= TETO_POR_ATOR || erros.length > 0) process.exitCode = 1;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.join(RAIZ, 'tools/sertao/alocacao.mjs')) await medir();
