// A gente no jogo de verdade, em fileiras: uma linha por tipo, uma coluna por direcao, na mesma camera e luz da partida.
//   node tools/sertao/prancha-gente.mjs --saida <pasta> [--tipos knight,scout] [--px 80,44,22] [--clima 0|1] [--cinza]
// Precisa do build (`npm run build:sertao`). Roda pela trava: node tools/trava-de-testes.js node tools/sertao/prancha-gente.mjs …
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { abrirJogo } from './navegador.mjs';

const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const pasta = path.resolve(opcao('--saida', 'test-output/prancha-gente'));
const tipos = opcao('--tipos', 'militia,axe_fighter,sword_fighter,bowman,crossbowman,lance_carrier,pikeman,scout,knight').split(',');
const zooms = opcao('--px', '80,44,22').split(',').map(Number);
const clima = Number(opcao('--clima', '0'));

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
try {
  mkdirSync(pasta, { recursive: true });
  const aba = await jogo.abrir('?recorte&pausado&semNevoa');
  await aba.keyboard.press('Escape');
  const centro = await aba.evaluate((lista) => {
    const s = window.__sertao.estado();
    const [x0, z0] = [46, 36];
    const porId = {}; const ordem = [];
    lista.forEach((tipo, linha) => {
      for (let d = 0; d < 8; d += 1) {
        const id = `u${9000 + linha * 8 + d}`;
        porId[id] = { id, lado: linha % 2 === 0 ? 0 : 1, tipo, gx: x0 + d * 2, gy: z0 + linha * 2, fsm: 'ocioso', fsmData: {}, condicao: 12000, direcao: d };
        ordem.push(id);
      }
    });
    const longe = (chave) => { const [gx, gy] = chave.split(',').map(Number); return gx < x0 - 3 || gx > x0 + 18 || gy < z0 - 3 || gy > z0 + lista.length * 2 + 2; };
    const recursos = Object.fromEntries(Object.entries(s.recursos).filter(([k]) => longe(k)));
    const { grupos: _g, ...resto } = s;
    window.__sertao.substituir({ ...resto, recursos, unidades: { porId, ordem } });
    // um passo: a tropa descobre o lugar onde esta
    window.__sertao.laco.avancar(1);
    for (const id of ['#ajuda', '#dica']) { const e = document.querySelector(id); if (e !== null) e.style.display = 'none'; }
    return { gx: x0 + 7, gy: z0 + lista.length - 1 };
  }, tipos);
  await aba.evaluate((c) => { window.__sertao.palco.mundo.fixarClima(c); }, clima);
  if (args.includes('--cinza')) await aba.evaluate(() => { document.querySelector('#jogo canvas').style.filter = 'grayscale(1)'; });
  for (const px of zooms) {
    await aba.evaluate((v) => { const { palco } = window.__sertao; palco.definirZoom(v.px); palco.centrarEm(v); }, { px, ...centro });
    await aba.waitForTimeout(700);
    const area = await aba.evaluate(() => { const r = document.querySelector('#jogo canvas').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
    // so o quadro da prancha: 16 celulas de largo por duas por tipo
    const [l, a] = [Math.min(area.width, px * 17), Math.min(area.height, px * (tipos.length * 2 + 1.5) * 0.8)];
    await aba.screenshot({ path: path.join(pasta, `gente-${px}.png`), clip: { x: area.x + (area.width - l) / 2, y: area.y + (area.height - a) / 2, width: l, height: a } });
  }
  console.log(`prancha: ${tipos.length} tipos em ${zooms.join(', ')} px; erros ${jogo.erros.length}`);
  if (jogo.erros.length > 0) { console.log(jogo.erros.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally {
  await jogo.fechar();
}
