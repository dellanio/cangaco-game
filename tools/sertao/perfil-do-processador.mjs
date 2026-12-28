// K-ENTREGA-CPU-NA-RADEON — em que funcao o quadro gasta o processador, e quanto disso e espera da placa. Perfil do proprio navegador, no build.
//   node tools/trava-de-testes.js node tools/sertao/perfil-do-processador.mjs [--placas radeon,rtx] [--rodadas 3] [--saida <pasta>]
// Cada rodada mede a cena das duas formas, uma logo depois da outra, no mesmo build: `perguntando` desfaz na aba o que
// `src/three/sertao/materia/ajustes-de-envio.ts` faz, e o Three volta a ler da placa. A carga da maquina muda, e assim muda para as duas.
// Com os nomes das funcoes: `npm run build:sertao -- --minify false` antes. Tempo e evidencia, nunca assercao.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { doCommit, olhar, opcoes } from './foto.mjs';
import { mediana, quantis } from './medida.mjs';
import { abrirJogo, lerPlaca, placaCerta, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const onde = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/processador'));
const rodadas = Number(opcao('--rodadas', '3'));
const SEGUNDOS = 6;
const VILA = JSON.parse(readFileSync(path.join(RAIZ, 'docs/propostas/evidencias/cadeias/vila.json'), 'utf8')).estado;
const CENAS = {
  obra: { busca: '?recorte&pausado', passos: 200, camera: { gx: 42, gy: 34, px: 60 } },
  vila: { busca: '?pausado', estado: VILA, camera: { gx: 33, gy: 34, px: 44 } },
};

/** Tempo proprio de cada funcao, em ms por segundo de relogio. `(program)` e codigo do navegador fora do JavaScript; `(idle)`, folga. */
function resumir(perfil) {
  const porNo = new Map(perfil.nodes.map((n) => [n.id, n])); const proprio = new Map(); const total = perfil.endTime - perfil.startTime;
  perfil.samples.forEach((id, i) => {
    const { callFrame: f } = porNo.get(id); const nome = `${f.functionName || '(sem nome)'}${f.url === '' ? '' : ` ${path.basename(f.url).replace(/-[\w-]{8}\./, '.')}:${f.lineNumber + 1}`}`;
    proprio.set(nome, (proprio.get(nome) ?? 0) + (perfil.timeDeltas[i] ?? 0));
  });
  return [...proprio].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([funcao, us]) => ({ funcao, msPorSegundo: Number(((us / total) * 1000).toFixed(1)) }));
}

mkdirSync(onde, { recursive: true });
const linhas = [];
for (const placa of opcao('--placas', 'radeon').split(',')) {
  const jogo = await abrirJogo({ placa });
  try {
    for (const [cena, c] of Object.entries(CENAS)) for (let rodada = 1; rodada <= rodadas; rodada += 1) for (const forma of rodada % 2 === 1 ? ['perguntando', 'lembrando'] : ['lembrando', 'perguntando']) {
      const aba = await jogo.abrir(c.busca);
      const lida = await lerPlaca(aba);
      if (!placaCerta(placa, lida)) throw new Error(`perfil: pedi ${placa} e veio ${lida}`);
      await aba.keyboard.press('Escape');
      const lembra = await aba.evaluate((tirar) => { const gl = window.__sertao.palco.desenhista.getContext(); if (tirar) { delete gl.getParameter; delete gl.pixelStorei; } return Object.hasOwn(gl, 'getParameter'); }, forma === 'perguntando');
      if (lembra !== (forma === 'lembrando')) throw new Error(`perfil: a forma ${forma} nao pegou`);
      await aba.evaluate(({ s, n }) => { const j = window.__sertao; j.palco.usarPerfil('automatico'); if (s !== null) j.substituir(s); if (n > 0) j.laco.avancar(n); }, { s: c.estado ?? null, n: c.passos ?? 0 });
      await olhar(aba, c.camera);
      await aba.evaluate(() => { window.__sertao.laco.retomar(); }); await aba.waitForTimeout(3000);
      const cdp = await aba.context().newCDPSession(aba);
      await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
      const medir = () => aba.evaluate(async (dura) => {
        const { palco } = window.__sertao; palco.medidas.cpuMs.length = 0; const quadros = []; let antes = null; const inicio = performance.now();
        await new Promise((fim) => { const q = (t) => { if (antes !== null) quadros.push(t - antes); antes = t; if (performance.now() - inicio < dura) window.requestAnimationFrame(q); else fim(); }; window.requestAnimationFrame(q); });
        return { quadros, desenho: [...palco.medidas.cpuMs], chamadas: palco.medidas.chamadas, triangulos: palco.medidas.triangulos };
      }, SEGUNDOS * 1000);
      const livre = await medir();
      await cdp.send('Profiler.start'); await medir(); const { profile } = await cdp.send('Profiler.stop');
      const linha = { placa: lida, cena, rodada, forma, fps: Number((1000 / (livre.quadros.reduce((a, b) => a + b, 0) / livre.quadros.length)).toFixed(1)), quadroMs: quantis(livre.quadros), desenhoMs: quantis(livre.desenho), chamadas: livre.chamadas, triangulos: livre.triangulos, funcoes: resumir(profile) };
      linhas.push(linha);
      console.log(`${placa} ${cena} ${rodada} ${forma}: ${linha.fps} FPS, quadro ${JSON.stringify(linha.quadroMs)}, desenho ${JSON.stringify(linha.desenhoMs)}`);
      for (const f of linha.funcoes.slice(0, 3)) console.log(`   ${String(f.msPorSegundo).padStart(7)} ms/s  ${f.funcao}`);
      await aba.close();
    }
  } finally { await jogo.fechar(); }
}
const resumo = {};
for (const l of linhas) (resumo[`${/radeon/i.test(l.placa) ? 'radeon' : 'rtx'}/${l.cena}/${l.forma}`] ??= []).push(l);
for (const [k, ls] of Object.entries(resumo)) {
  const m = (ler) => Number(mediana(ls.map(ler)).toFixed(1));
  resumo[k] = { corridas: ls.length, fps: m((l) => l.fps), quadroP95: m((l) => l.quadroMs.p95), piorQuadro: m((l) => l.quadroMs.pior), desenhoP50: m((l) => l.desenhoMs.p50), desenhoP95: m((l) => l.desenhoMs.p95), esperaPorSegundo: m((l) => l.funcoes.find((f) => f.funcao === 'getParameter')?.msPorSegundo ?? 0) };
  console.log(k, JSON.stringify(resumo[k]));
}
writeFileSync(path.join(onde, 'processador.json'), `${JSON.stringify({ ...doCommit(), segundos: SEGUNDOS, resumo, linhas }, null, 2)}\n`);
