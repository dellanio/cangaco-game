// K-ENTREGA-BASE-DE-MEDIDAS — o desenho no navegador, servido do build, com a placa lida do contexto WebGL. Evidencia, nunca assercao.
//   node tools/sertao/medir-tela.mjs --saida <arquivo.json> [--pagina sertao.html] [--placas rtx,radeon] [--casos vila-120,combate-300]
//                                    [--raiz <pasta>] [--segundos 30] [--corridas 2] [--velocidade 1]
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';
import { abrirJogo, lerPlaca, placaCerta, RAIZ } from './navegador.mjs';
import { criarCenarios, FASE } from './cenarios-sim.mjs';

const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const pagina = opcao('--pagina', 'sertao.html');
const segundos = Number(opcao('--segundos', '30'));
const corridas = Number(opcao('--corridas', '2'));
const raiz = path.resolve(opcao('--raiz', RAIZ));
/** caso -> o cenario da simulacao e a camera. A mesma cena nas duas paginas. */
const CASOS = {
  'vila-120': { cenario: 'mista-120', gx: 95, gy: 66 },
  'combate-300': { cenario: 'batalha-150x150', gx: 75, gy: 77 },
  'combate-600': { cenario: 'batalha-300x300', gx: 75, gy: 77 },
  'mista-1000': { cenario: 'mista-1000', gx: 95, gy: 85 },
};
const casos = opcao('--casos', 'vila-120,combate-300,combate-600').split(',');

/** O estado sai dos modulos da arvore medida: o save de uma nao serve na outra se a regra mudou. */
async function montarEstados() {
  const s = await createServer({ root: raiz, configFile: false, cacheDir: path.join(tmpdir(), 'pianco-medir-tela'), optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
  try {
    const { dadosDaFase, criarFase } = await s.ssrLoadModule('/src/sim/fase.ts');
    const { tileAndavel } = await s.ssrLoadModule('/src/sim/pathfinding.ts');
    const cenarios = criarCenarios({ criarFase, tileAndavel, dados: dadosDaFase(FASE) });
    return Object.fromEntries(casos.map((c) => { const { estado, comandos } = cenarios[CASOS[c].cenario](); delete estado.descoberto; return [c, { estado, ordens: comandos(2) }]; }));
  } finally { await s.close(); }
}

const quantis = (lista) => { const o = [...lista].sort((a, b) => a - b); const q = (p) => Number((o[Math.min(o.length - 1, Math.floor(p * o.length))] ?? 0).toFixed(2)); return { p50: q(0.5), p95: q(0.95), p99: q(0.99) }; };
const estados = await montarEstados();
const linhas = [];
for (const placa of opcao('--placas', 'rtx,radeon').split(',')) {
  const jogo = await abrirJogo({ pagina, placa, raiz });
  try {
    for (const caso of casos) {
      for (let corrida = 1; corrida <= corridas; corrida += 1) {
        const aba = await jogo.abrir(`?campanha=${FASE}&pausado`);
        const gpu = await lerPlaca(aba);
        await aba.keyboard.press('Escape');
        await aba.evaluate(({ estado, ordens, camera, velocidade }) => {
          const jogoAberto = window.__sertao ?? window.__mig;
          jogoAberto.substituir(estado);
          for (const o of ordens) jogoAberto.enviar(o);
          if (window.__sertao) { window.__sertao.palco.definirZoom(44); window.__sertao.palco.centrarEm(camera); } else window.__migRender.centrar(camera);
          while (jogoAberto.laco.velocidade < velocidade) jogoAberto.laco.acelerar();
          jogoAberto.laco.retomar();
        }, { ...estados[caso], camera: CASOS[caso], velocidade: Number(opcao('--velocidade', '1')) });
        await aba.waitForTimeout(6000);
        const m = await aba.evaluate(async (seg) => {
          const j = window.__sertao ?? window.__mig;
          const cpu = window.__sertao ? window.__sertao.palco.medidas.cpuMs : window.__migRender.frameMs;
          cpu.length = 0;
          const tick0 = j.estado().tick;
          const quadros = [];
          const inicio = performance.now();
          let antes = inicio;
          await new Promise((fim) => { const olhar = (t) => { quadros.push(t - antes); antes = t; if (t - inicio < seg * 1000) window.requestAnimationFrame(olhar); else fim(); }; window.requestAnimationFrame((t) => { antes = t; window.requestAnimationFrame(olhar); }); });
          const r = window.__sertao ? window.__sertao.palco.medidas : window.__migRender;
          const canvas = document.querySelector('#jogo canvas');
          const s = j.estado();
          return {
            quadros, cpu: [...cpu], ticks: s.tick - tick0, duracao: (performance.now() - inicio) / 1000, chamadas: r.chamadas ?? r.calls, triangulos: r.triangulos ?? r.triangles,
            unidades: s.unidades.ordem.length, lutando: s.unidades.ordem.filter((id) => s.unidades.porId[id].fsm.includes('luta') || s.unidades.porId[id].fsm.includes('atac')).length,
            visiveis: window.__sertao ? window.__sertao.palco.mundo.gente.vivos.size : null, resolucao: [canvas.width, canvas.height], dpr: window.devicePixelRatio,
            heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
          };
        }, segundos);
        const { quadros, cpu, ...resto } = m;
        const linha = { pagina, caso, placaPedida: placa, gpu, placaCerta: placaCerta(placa, gpu), corrida, fps: Number((quadros.length / m.duracao).toFixed(1)), quadroMs: quantis(quadros), cpuMs: quantis(cpu), ticksEsperados: Math.round(m.duracao * 10 * Number(opcao('--velocidade', '1'))), ...resto, duracao: Number(m.duracao.toFixed(1)) };
        linhas.push(linha);
        console.log(JSON.stringify(linha));
        await aba.close();
      }
    }
    if (jogo.erros.length > 0) linhas.push({ placa, erros: jogo.erros.slice(0, 5) });
  } finally { await jogo.fechar(); }
}
const saida = opcao('--saida', 'test-output/medir-tela.json');
mkdirSync(path.dirname(saida), { recursive: true });
writeFileSync(saida, `${JSON.stringify({ commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: raiz, encoding: 'utf8' }).trim(), maquina: cpus()[0].model, segundos, janela: [1920, 1080], linhas }, null, 2)}\n`);
const foraDaPlaca = linhas.filter((l) => l.placaCerta === false);
if (foraDaPlaca.length > 0) { console.error(`medir-tela: ${foraDaPlaca.length} medidas fora da placa pedida (${foraDaPlaca[0].placaPedida} pedida, ${foraDaPlaca[0].gpu} usada)`); process.exitCode = 1; }
