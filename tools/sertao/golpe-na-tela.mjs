// K-ARTE-GOLPE-QUE-SE-LE, aceite 5 — a mesma batalha, no mesmo passo e no zoom de trabalho, com e sem os efeitos: tiro, pancada, erro,
// galope e queda, nos dois perfis. O passo de cada um sai da simulacao, no Node; a pagina so o mostra.
//   node tools/trava-de-testes.js node tools/sertao/golpe-na-tela.mjs [--saida docs/propostas/evidencias/golpe-que-se-le]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirSim, andar, caderno, doCommit, fotografar, olhar, opcoes, sossegar } from './foto.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/golpe-que-se-le'));
const PX = 44;
/** Passos andados na pagina antes da foto: a poeira e a fumaca de antes ja estao la. */
const ANTES = 14;
const sim = await abrirSim();
const { step } = await sim.carregar('/src/sim/tick.ts');
const { lerGolpes } = await sim.carregar('/src/three/sertao/efeitos/golpes.ts');
const { diametroNaTela, RECEITA } = await sim.carregar('/src/three/sertao/efeitos/receitas.ts');
const { hashDoEstado } = await sim.carregar('/src/sim/hash-do-estado.ts');
const { tropasFrenteAFrente, MISTURADA } = await sim.carregar('/tests/helpers/batalha-ate-o-fim.ts');

const tipos = JSON.parse(readFileSync(path.join(RAIZ, 'data/units.json'), 'utf8'));
const MONTADOS = new Set(Object.values(tipos).flatMap((v) => (Array.isArray(v) ? v : v?.tipos ?? [])).filter((t) => t.montado === true).map((t) => t.id));

let s = step(tropasFrenteAFrente(60, MISTURADA), []);
const doLado = (l) => s.unidades.ordem.filter((id) => s.unidades.porId[id].lado === l);
s = step(s, [0, 1].map((lado) => ({ type: 'AttackUnit', unidades: doLado(lado), alvo: doLado(1 - lado)[0], lado })));
const passos = [s]; const golpes = [[]];
for (let i = 0; i < 400; i += 1) { const n = step(s, []); golpes.push(lerGolpes(s, n)); passos.push(n); s = n; }

const acharGolpe = (serve, desde = 40) => {
  for (let i = desde; i < golpes.length - 20; i += 1) { const g = golpes[i].find(serve); if (g !== undefined) return { i, x: g.x, z: g.z }; }
  return null;
};
/** O cavaleiro que mais andou em dez passos, ainda na carreira. */
function galope() {
  const [a, b] = [passos[ANTES + 6], passos[ANTES + 16]];
  let melhor = null;
  for (const id of b.unidades.ordem) {
    const [u, v] = [a.unidades.porId[id], b.unidades.porId[id]];
    if (u === undefined || !MONTADOS.has(v.tipo)) continue;
    const d = Math.hypot(u.gx - v.gx, u.gy - v.gy);
    if (melhor === null || d > melhor.d) melhor = { d, i: ANTES + 16, x: v.gx + 0.5, z: v.gy + 0.5 };
  }
  return melhor;
}
const queda = acharGolpe((g) => g.tipo === 'acerto' && g.matou);
/** De quem caiu a pe, o que ficou mais longe de gente em pe quando ja esta no chao: na foto, ninguem o cobre. */
function corpoAVista() {
  let melhor = null;
  for (let i = 40; i < passos.length - 30; i += 1) for (const g of golpes[i]) {
    if (!g.matou || g.alvo === null || MONTADOS.has(passos[i - 1].unidades.porId[g.alvo]?.tipo)) continue;
    const depois = passos[i + 26];
    const longe = depois.unidades.ordem.map((id) => depois.unidades.porId[id]).map((u) => ({ lado: u.lado, d: Math.hypot(u.gx + 0.5 - g.x, u.gy + 0.5 - g.z) }));
    // o lado local so ve a queda perto de gente dele
    if (!longe.some((u) => u.lado === 0 && u.d < 4)) continue;
    const d = Math.min(...longe.map((u) => u.d));
    if (melhor === null || d > melhor.d) melhor = { d, i: i + 26, antes: 32, x: g.x, z: g.z, tipo: passos[i - 1].unidades.porId[g.alvo].tipo };
  }
  return melhor;
}
const corpo = corpoAVista();
/** O acerto de uma arma na mao de um tipo: quem bateu ainda esta no passo de antes. */
const acertoDe = (arma, ...quais) => { for (let i = 40; i < golpes.length - 20; i += 1) { const g = golpes[i].find((k) => k.tipo === 'acerto' && !k.matou && k.arma === arma && (quais.length === 0 || quais.includes(passos[i - 1].unidades.porId[k.de]?.tipo))); if (g !== undefined) return { i, x: g.x, z: g.z }; } return null; };
const MOMENTOS = {
  tiro: acharGolpe((g) => g.tipo === 'disparo' && g.arma === 'virote'),
  fumaca: null,
  pancada: acharGolpe((g) => g.tipo === 'acerto' && g.arma === 'corpo' && !g.matou),
  // K-ARTE-GOLPE-POR-ARMA: a mesma vista para cada arma
  'arma-facao': acertoDe('corpo', 'militia', 'sword_fighter', 'axe_fighter'), 'arma-ferrao': acertoDe('corpo', 'pikeman'), 'arma-tiro': acertoDe('virote'), 'arma-bodoque': acertoDe('flecha'),
  erro: acharGolpe((g) => g.tipo === 'erro' && g.arma === 'corpo'),
  // K-ARTE-IMPACTO-POR-ARMA: o erro da mesma arma, para por ao lado do acerto
  'erro-tiro': acharGolpe((g) => g.tipo === 'erro' && g.arma === 'virote'), 'erro-bodoque': acharGolpe((g) => g.tipo === 'erro' && g.arma === 'flecha'),
  galope: galope(),
  queda: queda === null ? null : { ...queda, i: queda.i + 9 },
};
// tres passos depois do tiro perdido a terra ja saltou e o furo aparece
for (const n of ['erro-tiro', 'erro-bodoque']) if (MOMENTOS[n] !== null) MOMENTOS[n].i += 3;
// tres passos depois do disparo a fumaca ja abriu
// K-ARTE-QUEDA-DO-CORPO: o corpo ja parado no chao, de perto e no zoom de trabalho
MOMENTOS['caido-80'] = corpo === null ? null : { ...corpo, px: 80 }; MOMENTOS['caido-44'] = corpo;
if (MOMENTOS.tiro !== null) MOMENTOS.fumaca = { ...MOMENTOS.tiro, i: MOMENTOS.tiro.i + 3 };
const { falhas, afirmar } = caderno();
const fotos = []; const rodadas = [];
try {
  for (const [nome, m] of Object.entries(MOMENTOS)) if (!afirmar(m !== null, `${nome}: passo ${m?.i ?? 'nenhum'} da batalha`)) throw new Error(`sem ${nome} na batalha`);
  for (const [perfil, placa] of [['alto', 'rtx'], ['leve', 'radeon']]) {
    const jogo = await abrirJogo({ placa });
    try {
      const aba = await jogo.abrir(`?pausado&imagem=${perfil}`);
      const lida = await lerPlaca(aba);
      await sossegar(aba);
      await aba.evaluate((p) => { window.__sertao.palco.usarPerfil(p); }, perfil);
      mkdirSync(path.join(pasta, perfil), { recursive: true });
      for (const [nome, m] of Object.entries(MOMENTOS)) {
        await aba.evaluate((e) => { window.__sertao.substituir(e); }, passos[m.i - (m.antes ?? ANTES)]);
        await olhar(aba, { gx: m.x, gy: m.z, px: m.px ?? PX });
        await andar(aba, m.antes ?? ANTES);
        const p = await aba.evaluate((t) => window.__sertao.palco.telaDaCelula(t), { gx: m.x - 0.5, gy: m.z - 0.5 });
        const clip = { x: Math.max(0, Math.round(p.x - 220)), y: Math.max(0, Math.round(p.y - 170)), width: 440, height: 300 };
        const par = [];
        for (const com of [true, false]) {
          await aba.evaluate((v) => { const { malha } = window.__sertao.palco.mundo.efeitos.particulas; if (v) malha.layers.enable(0); else malha.layers.disableAll(); }, com);
          par.push(await fotografar(aba, path.join(pasta, perfil, `${nome}-${com ? 'com' : 'sem'}-efeitos.jpg`), { clip, momento: nome, comEfeitos: com }));
        }
        await aba.evaluate(() => { window.__sertao.palco.mundo.efeitos.particulas.malha.layers.enable(0); });
        const esperado = hashDoEstado(passos[m.i]);
        afirmar(par.every((f) => f.hash === esperado), `${perfil}, ${nome}: as duas fotos sao do passo ${m.i}, com o hash da simulacao`);
        if (nome.startsWith('caido')) afirmar(await aba.evaluate((q) => window.__sertao.palco.mundo.gente.mortos.some(({ corpo: c }) => Math.hypot(c.x1 - q.x, c.z1 - q.z) < 1 && c.fase1 >= 1), m), `${perfil}, ${nome}: o corpo esta no chao, no meio da foto`);
        afirmar(par[0].sha256 !== par[1].sha256, `${perfil}, ${nome}: a foto com os efeitos difere da foto sem eles`);
        afirmar(par.every((f) => f.perfil === perfil && f.camera.pxPorCelula === (m.px ?? PX)), `${perfil}, ${nome}: perfil ${par[0].perfil}, ${par[0].camera.pxPorCelula} pontos por celula`);
        fotos.push(...par);
      }
      afirmar(jogo.erros.length === 0, `${perfil}: erros do navegador: ${jogo.erros.slice(0, 3).join(' | ') || 'nenhum'}`);
      rodadas.push({ perfil, placa: lida, navegador: jogo.versao, erros: jogo.erros });
    } finally { await jogo.fechar(); }
  }
  const pontos = Object.fromEntries(Object.entries(RECEITA).map(([n, r]) => [n, { em44: Math.round(diametroNaTela(r, 44) * 10) / 10, em22: Math.round(diametroNaTela(r, 22) * 10) / 10 }]));
  writeFileSync(path.join(pasta, 'golpe-na-tela.json'), `${JSON.stringify({ ...doCommit(), rodadas, pontos, momentos: MOMENTOS, fotos, falhas }, null, 2)}\n`);
  if (falhas.length > 0) process.exitCode = 1;
} finally { await sim.fechar(); }
