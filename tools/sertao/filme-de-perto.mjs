// K-ARTE-GOLPE-POR-ARMA, aceite 4 — a passada e o golpe de cada classe, de perto, nos dois perfis. O jogo corre a 1x com o relogio da pagina na
// mao do roteiro: 25 quadros por segundo de jogo, nenhum perdido, e o filme comeca com a partida ja na tela.
//   node tools/trava-de-testes.js node tools/sertao/filme-de-perto.mjs [--saida docs/propostas/evidencias/filme-de-perto] [--so haste] [--perfil alto]
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirSim, caderno, doCommit, nomear, opcoes } from './foto.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/filme-de-perto'));
const quadros = path.join(RAIZ, 'test-output', 'filme-de-perto');
const [PX, QUADRO_MS, ANTES, DEPOIS] = [80, 40, 28, 16];
const CLASSES = { lamina: 'militia', haste: 'pikeman', cano: 'crossbowman', bodoque: 'bowman', funda: 'rogue', monta: 'knight' };
const so = opcao('--so', null)?.split(',') ?? Object.keys(CLASSES);
const PERFIS = [['alto', 'rtx'], ['leve', 'radeon']].filter(([p]) => opcao('--perfil', p) === p);

const sim = await abrirSim();
const { step } = await sim.carregar('/src/sim/tick.ts');
const { lerGolpes } = await sim.carregar('/src/three/sertao/efeitos/golpes.ts');
const { tropasFrenteAFrente, MISTURADA } = await sim.carregar('/tests/helpers/batalha-ate-o-fim.ts');
let s = step(tropasFrenteAFrente(60, [...MISTURADA, 'rogue']), []);
const doLado = (l) => s.unidades.ordem.filter((id) => s.unidades.porId[id].lado === l);
s = step(s, [0, 1].map((lado) => ({ type: 'AttackUnit', unidades: doLado(lado), alvo: doLado(1 - lado)[0], lado })));
const passos = [s]; const golpes = [[]];
for (let i = 0; i < 500; i += 1) { const n = step(s, []); golpes.push(lerGolpes(s, n)); passos.push(n); s = n; }

/** De cada classe, o primeiro golpe de quem mais andou antes dele: a passada e o golpe cabem no mesmo trecho. */
function cena(tipo) {
  const bateram = new Set(); let melhor = null;
  for (let i = ANTES + 1; i < passos.length - DEPOIS; i += 1) for (const g of golpes[i]) {
    const u = passos[i].unidades.porId[g.de];
    if (u === undefined || u.tipo !== tipo || u.lado !== 0 || bateram.has(g.de)) continue;
    bateram.add(g.de);
    const a = passos[i - ANTES].unidades.porId[g.de];
    const d = Math.hypot(u.gx - a.gx, u.gy - a.gy);
    if (melhor === null || d > melhor.andou) melhor = { quem: g.de, andou: d, i, gx: (u.gx * 2 + a.gx) / 3, gy: (u.gy * 2 + a.gy) / 3 };
  }
  return melhor;
}
const { falhas, afirmar } = caderno();
const filmes = [];
try {
  mkdirSync(pasta, { recursive: true });
  for (const [perfil, placa] of PERFIS) {
    const jogo = await abrirJogo({ placa });
    try {
      const aba = await jogo.abrir(`?pausado&imagem=${perfil}`, { relogio: 60_000 });
      const lida = await lerPlaca(aba);
      await aba.keyboard.press('Escape'); await aba.clock.runFor(80);
      await aba.evaluate((p) => { for (const id of ['#ajuda', '#dica']) { const e = document.querySelector(id); if (e !== null) e.style.display = 'none'; } window.__sertao.palco.usarPerfil(p); }, perfil);
      for (const jeito of so) {
        const c = cena(CLASSES[jeito]);
        if (!afirmar(c !== null && c.andou >= 2, `${perfil}, ${jeito}: ${c?.quem} anda ${c?.andou.toFixed(1)} celulas e bate no passo ${c?.i}`)) continue;
        rmSync(quadros, { recursive: true, force: true }); mkdirSync(quadros, { recursive: true });
        await aba.evaluate(({ e, v }) => { const j = window.__sertao; j.laco.pausar(); j.substituir(e); j.palco.definirZoom(v.px); j.palco.centrarEm(v); }, { e: passos[c.i - ANTES], v: { gx: c.gx, gy: c.gy, px: PX } });
        await aba.clock.runFor(120);
        const p = await aba.evaluate((t) => window.__sertao.palco.telaDaCelula(t), { gx: c.gx, gy: c.gy });
        const clip = { x: Math.max(260, Math.round(p.x - 400)), y: Math.max(0, Math.round(p.y - 300)), width: 800, height: 600 };
        await nomear(aba, [{ texto: `${jeito} · perfil ${perfil}`, x: clip.x + 90, y: clip.y + 10 }]);
        await aba.evaluate(() => { window.__sertao.laco.retomar(); });
        const clipes = {}; const total = Math.round(((ANTES + DEPOIS) * 100) / QUADRO_MS);
        for (let q = 0; q < total; q += 1) {
          await aba.clock.runFor(QUADRO_MS);
          const nome = await aba.evaluate((id) => window.__sertao.palco.mundo.gente.vivos.get(id)?.nome ?? null, c.quem);
          if (nome !== null) clipes[nome] = (clipes[nome] ?? 0) + 1;
          await aba.screenshot({ path: path.join(quadros, `${String(q).padStart(4, '0')}.jpg`), clip, type: 'jpeg', quality: 90 });
        }
        const tick = await aba.evaluate(() => { const j = window.__sertao; j.laco.pausar(); return j.estado().tick; });
        await nomear(aba);
        const arquivo = `${perfil}-${jeito}.webm`;
        execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(1000 / QUADRO_MS), '-i', path.join(quadros, '%04d.jpg'), '-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-pix_fmt', 'yuv420p', path.join(pasta, arquivo)]);
        const andados = tick - passos[c.i - ANTES].tick;
        afirmar(Object.keys(clipes).some((n) => /\.(marchar|andar|correr)$/.test(n)) && Object.keys(clipes).some((n) => /\.atacar$/.test(n)), `${perfil}, ${jeito}: passada e golpe no mesmo filme: ${JSON.stringify(clipes)}`);
        afirmar(Math.abs(andados - (total * QUADRO_MS) / 100) <= 1, `${perfil}, ${jeito}: ${total} quadros em ${andados} passos, a 1x`);
        filmes.push({ arquivo, perfil, jeito, tipo: CLASSES[jeito], ...c, quadros: total, porSegundo: 1000 / QUADRO_MS, passos: andados, pxPorCelula: PX, clipes });
      }
      afirmar(jogo.erros.length === 0, `${perfil}: erros do navegador: ${jogo.erros.slice(0, 3).join(' | ') || 'nenhum'}`);
      filmes.push({ perfil, placa: lida, navegador: jogo.versao });
    } finally { await jogo.fechar(); }
  }
  rmSync(quadros, { recursive: true, force: true });
  writeFileSync(path.join(pasta, 'filme-de-perto.json'), `${JSON.stringify({ ...doCommit(), filmes, falhas }, null, 2)}\n`);
  if (falhas.length > 0) process.exitCode = 1;
} finally { await sim.fechar(); }
