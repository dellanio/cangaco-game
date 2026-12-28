// K-ARTE-REGUA-FINAL — o "antes" da regua: a pagina 3D antiga, no build dela, com a mesma vila e a mesma tropa das cenas novas, nas duas placas.
// Aqui saem as fotos; a nota de antes, em critica.json, fala delas. O que a pagina deixou de receber (404) fica escrito, para a nota nao cobrar dela.
//   node tools/trava-de-testes.js node tools/sertao/regua-antes.mjs [--saida docs/propostas/evidencias/regua/antes]
// Precisa de npm run build:three.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirSim, doCommit, opcoes } from './foto.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const onde = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/regua/antes'));
const sim = await abrirSim();
const { step } = await sim.carregar('/src/sim/tick.ts');
const { tropasFrenteAFrente, MISTURADA } = await sim.carregar('/tests/helpers/batalha-ate-o-fim.ts');
const doLado = (s, lado) => s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u) => u.lado === lado);
let batalha = step(tropasFrenteAFrente(60, MISTURADA), []);
batalha = step(batalha, [0, 1].map((lado) => ({ type: 'AttackUnit', unidades: doLado(batalha, lado).map((u) => u.id), alvo: doLado(batalha, 1 - lado)[0].id, lado })));
for (let i = 0; i < 600 && doLado(batalha, 0).filter((u) => ['lutando', 'atirando', 'atacando'].includes(u.fsm)).length < 12; i += 1) batalha = step(batalha, []);
const briga = [...doLado(batalha, 0), ...doLado(batalha, 1)];
const CENAS = [
  { nome: 'vila', estado: JSON.parse(readFileSync(path.join(RAIZ, 'docs/propostas/evidencias/cadeias/vila.json'), 'utf8')).estado, camera: { gx: 33, gy: 34 } },
  { nome: 'batalha', estado: batalha, camera: { gx: briga.reduce((n, u) => n + u.gx, 0) / briga.length, gy: briga.reduce((n, u) => n + u.gy, 0) / briga.length } },
];
const fotos = []; const faltou = new Set(); mkdirSync(onde, { recursive: true });
try {
  for (const placa of ['rtx', 'radeon']) {
    const jogo = await abrirJogo({ pagina: 'three.html', placa });
    try {
      for (const c of CENAS) {
        const aba = await jogo.abrir('?pausado');
        await aba.keyboard.press('Escape');
        await aba.evaluate(({ estado, camera }) => { window.__mig.substituir(estado); window.__migRender.centrar(camera); window.__mig.laco.retomar(); }, c);
        await aba.waitForTimeout(6000);
        const arquivo = `${c.nome}-${placa}.jpg`;
        const custo = await aba.evaluate(() => ({ chamadas: window.__migRender.calls, triangulos: window.__migRender.triangles, tick: window.__mig.estado().tick }));
        const foto = await aba.screenshot({ path: path.join(onde, arquivo), type: 'jpeg', quality: 88 });
        fotos.push({ cena: c.nome, arquivo, placa: await lerPlaca(aba), ...custo, sha256: createHash('sha256').update(foto).digest('hex') });
        console.log(`${arquivo}: passo ${custo.tick}, ${custo.chamadas} chamadas, ${custo.triangulos} triangulos`);
        await aba.close();
      }
      for (const e of jogo.erros) faltou.add(e);
    } finally { await jogo.fechar(); }
  }
} finally { await sim.fechar(); }
writeFileSync(path.join(onde, 'antes.json'), `${JSON.stringify({ ...doCommit(), fotos, faltou: [...faltou] }, null, 2)}\n`);
