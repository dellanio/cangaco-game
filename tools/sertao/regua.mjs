// K-ARTE-REGUA-FINAL — as cenas em que as dez categorias sao julgadas, declaradas antes, nos dois perfis, com a mao do jogador nelas: selecao, ordem,
// planta na mao, painel aberto. Aqui saem as fotos, os filmes e o diagnostico do desenho; a nota e escrita depois de abrir cada uma.
//   node tools/sertao/regua.mjs [--saida docs/propostas/evidencias/regua] [--perfis alto,leve]
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { montarCenas } from './cenas-da-medida.mjs';
import { FASE } from './cenarios-sim.mjs';
import { caderno, doCommit, fotografar, olhar, opcoes } from './foto.mjs';
import { instrumentar, memoriaDeTextura, quantis } from './medida.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { apertar } = createRequire(import.meta.url)('../shots/_sala.js');
const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/regua'));
const { falhas, afirmar } = caderno();
const ler = (arquivo) => { const f = path.join(RAIZ, arquivo); return existsSync(f) ? readFileSync(f, 'utf8') : null; };
const cenas = await montarCenas(RAIZ, ['combate-300'], 200);
const PLACA = { alto: 'rtx', leve: 'radeon' };
/**
 * nome -> pagina, camera e o que a mao faz. `clima`: 1 chuva, 0 seca, null o do passo. `save`: a vila das cadeias. `anda`: passos antes da foto.
 * Os gestos usam o mouse na pagina; `estado` monta a situacao.
 */
const CENAS = [
  { nome: 'vila', busca: '?pausado', save: true, gx: 33, gy: 34, px: 44, clima: 1, mao: 'casa' },
  { nome: 'cadeia-do-pao', busca: '?recorte&pausado', gx: 35, gy: 32, px: 80, clima: 1, anda: 120, mao: 'nada' },
  { nome: 'obra', busca: '?recorte&pausado', gx: 42, gy: 34, px: 60, clima: 1, anda: 200, mao: 'planta' },
  { nome: 'batalha', busca: `?campanha=${FASE}&pausado`, luta: true, gx: 75, gy: 77, px: 44, clima: 0, mao: 'tropa' },
  { nome: 'batalha-perto', busca: `?campanha=${FASE}&pausado`, luta: true, gx: 75, gy: 77, px: 80, clima: 0, mao: 'nada' },
  { nome: 'batalha-longe', busca: `?campanha=${FASE}&pausado`, luta: true, gx: 75, gy: 77, px: 22, clima: 0, mao: 'nada' },
  { nome: 'forte', busca: '?campanha=fase-10-cabedelo&pausado', aberta: true, gx: 104, gy: 52, px: 44, clima: 0, mao: 'nada' },
  { nome: 'feira', busca: '?campanha=fase-05-campina-grande&pausado', aberta: true, gx: 64, gy: 63, px: 60, clima: 0, mao: 'nada' },
  { nome: 'cidade', busca: '?campanha=fase-09-joao-pessoa&pausado', aberta: true, gx: 78, gy: 70, px: 22, clima: 0, mao: 'nada' },
  { nome: 'chuva', busca: '?recorte&pausado', gx: 33, gy: 33, px: 44, clima: 1, anda: 300, mao: 'nada' },
  { nome: 'seca', busca: '?recorte&pausado', gx: 33, gy: 33, px: 44, clima: 0, anda: 300, mao: 'nada' },
  { nome: 'fim', busca: '?campanha=fase-01-pianco&pausado', aberta: true, gx: 24, gy: 24, px: 44, clima: 1, mao: 'fim' },
];
const naTela = (aba, tile, sobe = 0) => aba.evaluate(({ t, s }) => { const p = window.__sertao.palco.telaDaCelula(t); const q = document.querySelector('#jogo canvas').getBoundingClientRect(); return { x: q.left + p.x, y: q.top + p.y - s }; }, { t: tile, s: sobe });
const primeiro = (aba, tipo) => aba.evaluate((qual) => { const s = window.__sertao.estado(); const v = window.__sertao.palco.vista; const l = s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u) => u.lado === 0 && u.tipo === qual); const d = (u) => Math.abs(u.gx - v.x) + Math.abs(u.gy - v.z); return l.sort((a, b) => d(a) - d(b))[0] ?? null; }, tipo);

for (const perfil of opcao('--perfis', 'alto,leve').split(',')) {
  const jogo = await abrirJogo({ placa: PLACA[perfil] });
  const onde = path.join(pasta, perfil); mkdirSync(onde, { recursive: true });
  const linhas = []; let placa = null;
  try {
    for (const c of CENAS) {
      const filmar = ['vila', 'batalha'].includes(c.nome);
      const rolo = path.join(RAIZ, 'test-output', `regua-${perfil}-${c.nome}`); rmSync(rolo, { recursive: true, force: true });
      const aba = await jogo.abrir(c.busca, filmar ? { filme: rolo } : {});
      placa ??= await lerPlaca(aba);
      await aba.keyboard.press('Escape');
      const consulta = await instrumentar(aba);
      await aba.evaluate((p) => { window.__sertao.palco.usarPerfil(p); }, perfil);
      if (c.save === true) {
        const texto = ler('docs/propostas/evidencias/cadeias/vila.json');
        if (!afirmar(texto !== null, `${perfil}/${c.nome}: a vila das cadeias existe`)) { await aba.close(); continue; }
        await aba.evaluate((t) => { window.__sertao.substituir(JSON.parse(t).estado); }, texto);
      }
      if (c.luta === true) await aba.evaluate((s) => { window.__sertao.substituir(s); }, cenas['combate-300'].estado);
      if (c.aberta === true) await aba.evaluate(() => { const { palco } = window.__sertao; const antes = palco.atualizar; palco.atualizar = (s) => { const { descoberto: _n, ...aberto } = s; antes(aberto); }; palco.reiniciar(); palco.atualizar(window.__sertao.estado()); });
      await aba.evaluate((v) => { window.__sertao.palco.mundo.fixarClima(v); }, c.clima);
      await olhar(aba, c);
      // a partida anda de verdade: com fumaca, poeira e golpe no ar
      await aba.evaluate(() => { window.__sertao.laco.retomar(); });
      await aba.waitForTimeout(((c.anda ?? 60) / 10) * 1000);
      if (c.mao === 'casa') { const p = await aba.evaluate(() => { const s = window.__sertao.estado(); const m = s.predios.ordem.map((id) => s.predios.porId[id]).find((q) => q.tipo === 'mill' && q.estado === 'completo'); return m === undefined ? null : { gx: m.gx + 1, gy: m.gy }; }); if (p !== null) { const t = await naTela(aba, p); await aba.mouse.click(t.x, t.y); } }
      if (c.mao === 'planta') { await apertar(aba, '#menu-build .subaba[data-grupo="comida"]'); await apertar(aba, '#menu-build [data-predio="bakery"]'); const t = await naTela(aba, { gx: 44, gy: 37 }); await aba.mouse.move(t.x, t.y); }
      if (c.mao === 'tropa') {
        const u = await primeiro(aba, 'bowman');
        if (afirmar(u !== null, `${perfil}/${c.nome}: ha atirador para escolher`)) { const t = await naTela(aba, u, 12); await aba.mouse.click(t.x, t.y); const d = await naTela(aba, { gx: 80, gy: 72 }); await aba.mouse.move(d.x, d.y); }
      }
      if (c.mao === 'fim') await aba.evaluate(() => { const j = window.__sertao; const s = j.estado(); j.substituir({ ...s, partida: { fim: 'derrota', tick: s.tick } }); });
      const custo = await aba.evaluate(async () => {
        const m = window.__medida; const { palco } = window.__sertao; m.quadros.length = 0; m.gpuMs.length = 0; const quadros = []; let antes = null; const inicio = performance.now();
        await new Promise((fim) => { const q = (t) => { if (antes !== null) quadros.push(t - antes); antes = t; if (performance.now() - inicio < 5000) window.requestAnimationFrame(q); else fim(); }; window.requestAnimationFrame(q); });
        return { quadros, cpu: [...m.quadros], gpu: [...m.gpuMs], chamadas: palco.medidas.chamadas, triangulos: palco.medidas.triangulos, perfil: palco.perfil };
      });
      const foto = await fotografar(aba, path.join(onde, `${c.nome}.jpg`));
      const textura = await memoriaDeTextura(aba);
      const linha = { cena: c.nome, foto, custo: { fps: Number((1000 / (custo.quadros.reduce((a, b) => a + b, 0) / custo.quadros.length)).toFixed(1)), quadroMs: quantis(custo.quadros), cpuMs: quantis(custo.cpu), gpuMs: custo.gpu.length > 0 ? quantis(custo.gpu) : consulta, chamadas: custo.chamadas, triangulos: custo.triangulos, texturaMiB: textura.MiB } };
      afirmar(custo.perfil === perfil && custo.chamadas <= 150 && custo.triangulos <= 1_200_000 && textura.MiB <= 256, `${perfil}/${c.nome}: ${linha.custo.fps} FPS, ${custo.chamadas} chamadas, ${custo.triangulos} triangulos, ${textura.MiB} MiB`);
      await aba.close();
      if (filmar) { const [f] = readdirSync(rolo); const filme = `${c.nome}.webm`; rmSync(path.join(onde, filme), { force: true }); renameSync(path.join(rolo, f), path.join(onde, filme)); linha.filme = filme; }
      linhas.push(linha);
    }
    afirmar(jogo.erros.length === 0, `${perfil}: ${jogo.erros.length} erros no console ${jogo.erros[0] ?? ''}`);
  } finally { await jogo.fechar(); }
  writeFileSync(path.join(onde, 'regua.json'), `${JSON.stringify({ ...doCommit(), navegador: jogo.versao, placa, perfil, cenas: linhas, falhas: falhas.filter((f) => f.startsWith(perfil)) }, null, 2)}\n`);
}
if (falhas.length > 0) process.exitCode = 1;
