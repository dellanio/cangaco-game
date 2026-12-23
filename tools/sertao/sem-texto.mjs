// K-ARTE-RECORTE-SEM-TEXTO — a cena sem rotulo nenhum: de onde vem o fuba, por que a padaria parou e para onde a tropa olha. Some com
// todo texto da pagina, espera o jogo chegar no estado certo e grava a captura com o estado lido ao lado.
//   node tools/sertao/sem-texto.mjs [--saida docs/propostas/evidencias/recorte/sem-texto] [--placa rtx]
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/recorte/sem-texto'));
const SEMENTE = 1;

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const falhas = [];
const capturas = [];
try {
  mkdirSync(pasta, { recursive: true });
  const aba = await jogo.abrir(`?recorte&pausado&semente=${SEMENTE}`);
  await aba.keyboard.press('Escape');
  await aba.addStyleTag({ content: 'body * { visibility: hidden !important } #jogo canvas { visibility: visible !important }' });
  await aba.evaluate(() => { window.__sertao.palco.mundo.fixarClima(0); });
  const texto = await aba.evaluate(() => document.body.innerText.trim());
  if (texto !== '') falhas.push(`sobrou texto na pagina: ${JSON.stringify(texto.slice(0, 80))}`);

  /** Anda de um em um, um quadro por passo com tempo de foto, ate `quando` (um corpo de funcao sobre o jogo) dar verdadeiro. */
  const ate = (quando, teto) => aba.evaluate(async ({ corpo, limite }) => {
    const j = window.__sertao; const teste = new Function('j', corpo);
    for (let i = 0; i <= limite; i += 1) {
      const achado = teste(j);
      if (achado) return { passos: i, achado };
      j.laco.avancar(1); j.palco.tempoDeFoto(100);
      await new Promise((r) => { window.requestAnimationFrame(r); });
    }
    return null;
  }, { corpo: quando, limite: teto });

  async function fotografar(nome, vista, ler) {
    await aba.evaluate((v) => { window.__sertao.palco.definirZoom(v.px); window.__sertao.palco.centrarEm(v); }, vista);
    await aba.waitForTimeout(500);
    const e = await aba.evaluate((corpo) => {
      const j = window.__sertao; const { palco } = j; const r = document.querySelector('#jogo canvas').getBoundingClientRect();
      return { lido: new Function('j', corpo)(j), px: palco.vista.pxPorCelula, centro: [palco.vista.x, palco.vista.z], tick: j.estado().tick, hash: j.hash(), lado: j.lado, area: { x: r.x, y: r.y, width: r.width, height: r.height } };
    }, ler);
    const arquivo = `${nome}.jpg`;
    const foto = await aba.screenshot({ path: path.join(pasta, arquivo), clip: e.area, type: 'jpeg', quality: 88 });
    const estado = { camera: { pxPorCelula: e.px, centro: e.centro }, lado: e.lado, semente: SEMENTE, tick: e.tick, hash: e.hash, clima: 'seca', resolucao: [1920, 1080], textoVisivel: texto !== '', lido: e.lido };
    writeFileSync(path.join(pasta, `${arquivo}.json`), `${JSON.stringify(estado, null, 2)}\n`);
    capturas.push({ arquivo, tick: e.tick, lido: e.lido, sha256: createHash('sha256').update(foto).digest('hex') });
    return e.lido;
  }
  const CASA = (tipo) => `const e = j.estado(); const p = e.predios.ordem.map((id) => e.predios.porId[id]).find((q) => q.tipo === '${tipo}' && q.estado === 'completo');`;

  // ---------------------------------------------------------------- 1. de onde vem o fuba
  const FUBA = `const g = [...j.palco.mundo.gente.vivos.values()].find((c) => c.carga === 'flour'); return g ? { quem: g.id, x: g.x1, z: g.z1 } : null;`;
  const naPorta = await ate(`${CASA('mill')} return (p.estoque.saida.flour ?? 0) > 0 ? { gx: p.gx, gy: p.gy, sacos: p.estoque.saida.flour } : null;`, 1500);
  if (naPorta === null) falhas.push('o moinho nao fez fuba');
  else {
    const lido = await fotografar('fuba-na-porta-do-moinho', { px: 80, gx: naPorta.achado.gx + 1, gy: naPorta.achado.gy + 2 }, `${CASA('mill')} return { sacosNaSaida: p.estoque.saida.flour ?? 0, moinhoAnda: j.palco.mundo.predios.naTela.get(p.id).anda };`);
    if (lido.sacosNaSaida < 1) falhas.push('a captura da porta nao tem saco');
  }
  const noOmbro = await ate(`${CASA('mill')} const s = [p.gx + 1.5, p.gy + 3.5]; const g = [...j.palco.mundo.gente.vivos.values()].find((c) => c.carga === 'flour' && Math.hypot(c.x1 - s[0], c.z1 - s[1]) > 2.5); return g ? { quem: g.id, x: g.x1, z: g.z1 } : null;`, 1500);
  if (noOmbro === null) falhas.push('ninguem levou fuba');
  else for (const px of [80, 44]) await fotografar(`fuba-no-ombro-${px}px`, { px, gx: Math.round(noOmbro.achado.x) - 1, gy: Math.round(noOmbro.achado.z) - 1 }, FUBA);

  // ---------------------------------------------------------------- 2. por que a padaria parou
  await aba.evaluate((corpo) => { const j = window.__sertao; const id = new Function('j', corpo)(j); j.enviar({ type: 'SetBuildingPaused', predio: id, pausado: true }); }, `${CASA('mill')} return p.id;`);
  // a parada tem de durar: nem saco a caminho, nem fumaca do ultimo ciclo
  const parou = await ate(`${CASA('bakery')} window.__parada = j.palco.mundo.placas.noAlto.get(p.id) === 'falta:flour' ? (window.__parada ?? 0) + 1 : 0; return window.__parada > 80 ? { gx: p.gx, gy: p.gy } : null;`, 3500);
  if (parou === null) falhas.push('a padaria nao parou por falta de fuba');
  else {
    for (const px of [80, 44, 22]) {
      const lido = await fotografar(`padaria-parada-${px}px`, { px, gx: parou.achado.gx + 2, gy: parou.achado.gy + 1 }, `${CASA('bakery')} const v = j.palco.mundo.predios.naTela.get(p.id); return { placa: j.palco.mundo.placas.noAlto.get(p.id) ?? null, causa: v.causa, falta: v.falta, anda: v.anda, fubaNaEntrada: p.estoque.entrada.flour ?? 0 };`);
      if (lido.placa !== 'falta:flour' || lido.anda || lido.fubaNaEntrada !== 0) falhas.push(`padaria ${px}px: ${JSON.stringify(lido)}`);
    }
  }

  // ---------------------------------------------------------------- 3. para onde a tropa olha
  const TROPA = `const e = j.estado(); const us = e.unidades.ordem.map((id) => e.unidades.porId[id]).filter((u) => u.lado === j.lado && ['militia', 'bowman', 'knight'].includes(u.tipo));`;
  // parado, a tela segue a direcao da regra; andando, a regra so troca a direcao na chegada, e a tela segue o passo dado
  const RUMO = `${TROPA} const vivos = j.palco.mundo.gente.vivos; const oito = (g) => Math.round(((Math.PI - g) / (Math.PI / 4) % 8 + 8) % 8) % 8;
    return us.map((u) => { const c = vivos.get(u.id); const dx = c.x1 - c.x0; const dz = c.z1 - c.z0; const anda = Math.hypot(dx, dz) > 0.012; return { id: u.id, tipo: u.tipo, fsm: u.fsm, anda, rumo: anda ? oito(Math.atan2(dx, dz)) : u.direcao, tela: oito(c.g1) }; });`;
  const mandar = (destino, direcao) => aba.evaluate(({ corpo, d, f }) => { const j = window.__sertao; const ids = new Function('j', corpo)(j); j.enviar({ type: 'MoveUnits', unidades: ids, destino: d, direcao: f }); }, { corpo: `${TROPA} return us.map((u) => u.id);`, d: destino, f: direcao });
  const conferir = (nome, lido, certos) => { const errados = lido.filter((u) => u.rumo !== u.tela); if (errados.length > 0 || !certos) falhas.push(`${nome}: ${JSON.stringify(lido)}`); };
  await mandar({ gx: 48, gy: 41 }, 2);
  const saiuDe = await aba.evaluate((corpo) => { const j = window.__sertao; const us = new Function('j', corpo)(j); return us.reduce((s, u) => s + u.gx, 0) / us.length; }, `${TROPA} return us;`);
  const marchando = await ate(`${TROPA} const n = us.filter((u) => u.fsm === 'marchando').length; const quietos = us.filter((u) => { const c = j.palco.mundo.gente.vivos.get(u.id); return Math.hypot(c.x1 - c.x0, c.z1 - c.z0) <= 0.012; }).length;
    const retos = us.every((u) => { const c = j.palco.mundo.gente.vivos.get(u.id); return Math.abs(c.g1 - c.g0) < 0.01; }); return n >= 10 && quietos <= 3 && retos && us.reduce((s, u) => s + u.gx, 0) / us.length > ${saiuDe + 4} ? { gx: Math.round(us.reduce((s, u) => s + u.gx, 0) / us.length), gy: Math.round(us.reduce((s, u) => s + u.gy, 0) / us.length) } : null;`, 300);
  if (marchando === null) falhas.push('a tropa nao marchou');
  else for (const px of [80, 44]) await fotografar(`tropa-em-marcha-${px}px`, { px, ...marchando.achado }, RUMO).then((l) => conferir(`marcha ${px}px`, l, true));
  const formada = await ate(`${TROPA} window.__formada = us.every((u) => u.fsm === 'ocioso' && u.direcao === 2) ? (window.__formada ?? 0) + 1 : 0; return window.__formada > 12 ? { gx: Math.round(us.reduce((s, u) => s + u.gx, 0) / us.length), gy: Math.round(us.reduce((s, u) => s + u.gy, 0) / us.length) } : null;`, 900);
  if (formada === null) falhas.push('a tropa nao se formou para o leste');
  else for (const px of [80, 44, 22]) await fotografar(`tropa-formada-leste-${px}px`, { px, ...formada.achado }, RUMO).then((l) => conferir(`formada ${px}px`, l, l.every((u) => u.tela === 2)));

  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: RAIZ, encoding: 'utf8' }).trim();
  const limpa = execFileSync('git', ['status', '--short', '--', 'src', 'data', 'public'], { cwd: RAIZ, encoding: 'utf8' }).trim() === '';
  writeFileSync(path.join(pasta, 'sem-texto.json'), `${JSON.stringify({ commit, arvoreLimpa: limpa, navegador: jogo.versao, placa: await lerPlaca(aba), janela: [1920, 1080], semente: SEMENTE, textoVisivel: texto !== '', capturas, erros: jogo.erros, falhas }, null, 2)}\n`);
  console.log(`sem-texto: ${capturas.length} capturas, falhas ${falhas.length}, erros ${jogo.erros.length}`);
  if (falhas.length + jogo.erros.length > 0) { console.log([...falhas, ...jogo.erros.slice(0, 5)].join('\n')); process.exitCode = 1; }
} finally {
  await jogo.fechar();
}
