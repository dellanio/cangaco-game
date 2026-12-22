// K-ARTE-RECORTE-RODADAS — uma rodada de arte: as 12 vistas (3 zooms x seca e chuva x cor e cinza), um filme curto com a partida
// andando e o custo do quadro. A mesma semente, o mesmo passo, as mesmas ordens e a mesma camera em toda rodada.
//   node tools/sertao/vistas.mjs --rodada 1 [--situacao vila|luta] [--pasta docs/propostas/evidencias/recorte] [--placa rtx] [--semFilme]
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
/** A vila trabalhando, e a segunda situacao de controle: outro sorteio, outro lugar, a tropa na luta. */
const SITUACOES = {
  vila: { semente: 1, ate: 250, ordens: [], vistas: [{ px: 80, gx: 36, gy: 34 }, { px: 44, gx: 38, gy: 35 }, { px: 22, gx: 40, gy: 36 }] },
  luta: {
    // no passo 187 ha corpo a corpo, bodoqueiro atirando, reforco chegando e um caido
    semente: 5, ate: 187, vistas: [{ px: 80, gx: 54, gy: 43 }, { px: 44, gx: 52, gy: 42 }, { px: 22, gx: 48, gy: 40 }],
    ordens: [
      { tick: 2, tipos: ['militia'], comando: { type: 'MoveUnits', destino: { gx: 55, gy: 43 }, direcao: 2, colunas: 3 } },
      { tick: 2, tipos: ['bowman'], comando: { type: 'MoveUnits', destino: { gx: 46, gy: 43 }, direcao: 2, colunas: 3 } },
      { tick: 2, tipos: ['knight'], comando: { type: 'MoveUnits', destino: { gx: 62, gy: 41 }, direcao: 4 } },
      ...[130, 131, 132].map((tick) => ({ tick, tipos: ['militia', 'knight'], comando: { type: 'AttackUnit' } })),
      { tick: 170, tipos: ['bowman'], comando: { type: 'AttackUnit' } },
    ],
  },
};
const nome = opcao('--situacao', 'vila');
const situacao = SITUACOES[nome];
if (situacao === undefined) throw new Error(`vistas: situacao desconhecida: ${nome}`);
const pasta = path.resolve(RAIZ, opcao('--pasta', 'docs/propostas/evidencias/recorte'), `rodada-${opcao('--rodada', '1')}`, nome);
/** Os passos finais saem um por quadro, com tempo de foto, para a fumaca e o po estarem no ar. */
const DEVAGAR = 40;

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const falhas = [];
try {
  mkdirSync(pasta, { recursive: true });
  const busca = `?recorte&pausado&semente=${situacao.semente}`;
  const preparar = async (aba) => {
    await aba.keyboard.press('Escape');
    await aba.evaluate(async ({ ate, ordens, devagar, vista }) => {
      const j = window.__sertao;
      const quadro = () => new Promise((r) => { window.requestAnimationFrame(r); });
      j.palco.definirZoom(vista.px); j.palco.centrarEm(vista);
      // a ajuda e a dica cobririam o mundo; a moldura da interface e julgada nos percursos
      for (const id of ['#ajuda', '#dica']) { const e = document.querySelector(id); if (e !== null) e.style.display = 'none'; }
      while (j.estado().tick < ate) {
        const { tick } = j.estado();
        for (const o of ordens) if (o.tick === tick) {
          const e = j.estado(); const todos = e.unidades.ordem.map((id) => e.unidades.porId[id]);
          for (const tipo of o.tipos) {
            const unidades = todos.filter((u) => u.lado === j.lado && u.tipo === tipo).map((u) => u.id);
            const alvo = todos.find((u) => u.lado !== j.lado)?.id;
            if (unidades.length > 0) j.enviar({ ...o.comando, unidades, ...(o.comando.type === 'AttackUnit' ? { alvo } : {}) });
          }
        }
        j.laco.avancar(1);
        if (ate - tick <= devagar) { j.palco.tempoDeFoto?.(100); await quadro(); }
      }
    }, { ate: situacao.ate, ordens: situacao.ordens, devagar: DEVAGAR, vista: situacao.vistas[0] });
  };

  // ---------------------------------------------------------------- as doze vistas
  const aba = await jogo.abrir(busca);
  await preparar(aba);
  const cena = await aba.evaluate(() => ({ tick: window.__sertao.estado().tick, hash: window.__sertao.hash(), lado: window.__sertao.lado, mapa: window.__sertao.mapa() }));
  const lista = [];
  for (const [clima, peso] of [['seca', 0], ['chuva', 1]]) {
    for (const v of situacao.vistas) {
      await aba.evaluate(({ peso: p, vista }) => {
        const { palco } = window.__sertao;
        palco.mundo.fixarClima(p); palco.definirZoom(vista.px); palco.centrarEm(vista);
      }, { peso, vista: v });
      await aba.waitForTimeout(700);
      const real = await aba.evaluate(() => {
        const { palco } = window.__sertao; const r = document.querySelector('#jogo canvas').getBoundingClientRect();
        return { px: palco.vista.pxPorCelula, centro: [palco.vista.x, palco.vista.z], verde: palco.mundo.ambiente.uVerde.value, chamadas: palco.medidas.chamadas, triangulos: palco.medidas.triangulos, tick: window.__sertao.estado().tick, area: { x: r.x, y: r.y, width: r.width, height: r.height } };
      });
      // o que se pediu tem de ser o que o jogo mostra
      if (Math.abs(real.px - v.px) > 0.01) falhas.push(`${clima} ${v.px}px: o jogo esta em ${real.px} px por celula`);
      if ((peso === 1) !== (real.verde > 0.9)) falhas.push(`${clima} ${v.px}px: o clima do desenho nao mudou (verde ${real.verde})`);
      if (real.tick !== cena.tick) falhas.push(`${clima} ${v.px}px: o passo mudou (${real.tick})`);
      for (const leitura of ['cor', 'cinza']) {
        await aba.evaluate((l) => { document.querySelector('#jogo canvas').style.filter = l === 'cinza' ? 'grayscale(1)' : ''; }, leitura);
        const arquivo = `${clima}-${v.px}px-${leitura}.jpg`;
        const foto = await aba.screenshot({ path: path.join(pasta, arquivo), clip: real.area, type: 'jpeg', quality: 86 });
        const estado = { camera: { pxPorCelula: real.px, centro: real.centro }, lado: cena.lado, semente: situacao.semente, tick: real.tick, hash: cena.hash, clima, resolucao: [1920, 1080], leitura };
        writeFileSync(path.join(pasta, `${arquivo}.json`), `${JSON.stringify(estado, null, 2)}\n`);
        lista.push({ arquivo, clima, leitura, pxPorCelula: real.px, chamadas: real.chamadas, triangulos: real.triangulos, sha256: createHash('sha256').update(foto).digest('hex') });
      }
    }
  }
  const placa = await lerPlaca(aba);
  // ---------------------------------------------------------------- o custo, com a partida andando no zoom do meio
  const meio = situacao.vistas[1];
  const custo = await aba.evaluate(async (v) => {
    const { palco, laco } = window.__sertao;
    document.querySelector('#jogo canvas').style.filter = '';
    palco.mundo.fixarClima(null); palco.definirZoom(v.px); palco.centrarEm(v);
    laco.retomar();
    await new Promise((r) => { setTimeout(r, 1500); });
    palco.medidas.cpuMs.length = 0;
    const [q0, t0] = [palco.medidas.quadros, window.performance.now()];
    await new Promise((r) => { setTimeout(r, 8000); });
    const o = [...palco.medidas.cpuMs].sort((a, b) => a - b);
    const m = { segundos: (window.performance.now() - t0) / 1000, quadros: palco.medidas.quadros - q0, cpuP50: o[Math.floor(o.length * 0.5)], cpuP95: o[Math.floor(o.length * 0.95)], chamadas: palco.medidas.chamadas, triangulos: palco.medidas.triangulos, texturas: palco.desenhista.info.memory.textures, geometrias: palco.desenhista.info.memory.geometries };
    laco.pausar();
    return { ...m, fps: Number((m.quadros / m.segundos).toFixed(1)), cpuP50: Number(m.cpuP50.toFixed(2)), cpuP95: Number(m.cpuP95.toFixed(2)), segundos: Number(m.segundos.toFixed(2)) };
  }, meio);
  await aba.close();

  // ---------------------------------------------------------------- o filme: aproximar, escolher, mandar, interromper e sair
  let filme = null;
  if (!args.includes('--semFilme')) {
    const provisorio = path.join(RAIZ, 'test-output', `filme-${nome}`);
    rmSync(provisorio, { recursive: true, force: true });
    const f = await jogo.abrir(busca, { filme: provisorio });
    await preparar(f);
    const tela = (gx, gy) => f.evaluate((t) => window.__sertao.palco.telaDaCelula(t), { gx, gy });
    const tropa = () => f.evaluate(() => { const e = window.__sertao.estado(); const u = e.unidades.ordem.map((id) => e.unidades.porId[id]).filter((x) => x.lado === window.__sertao.lado && ['militia', 'bowman', 'knight'].includes(x.tipo)); return { x0: Math.min(...u.map((q) => q.gx)), x1: Math.max(...u.map((q) => q.gx)), y0: Math.min(...u.map((q) => q.gy)), y1: Math.max(...u.map((q) => q.gy)) }; });
    await f.evaluate((v) => { const { palco, laco } = window.__sertao; palco.definirZoom(v.px); palco.centrarEm(v); laco.retomar(); }, meio);
    await f.waitForTimeout(2500);
    const c = await tela(situacao.vistas[0].gx, situacao.vistas[0].gy);
    await f.mouse.move(c.x, c.y);
    for (let i = 0; i < 5; i += 1) { await f.mouse.wheel(0, -120); await f.waitForTimeout(140); }
    await f.waitForTimeout(4000);
    for (let i = 0; i < 5; i += 1) { await f.mouse.wheel(0, 120); await f.waitForTimeout(140); }
    const t = await tropa();
    const [a, b] = [await tela(t.x0 - 1, t.y0 - 1), await tela(t.x1 + 1, t.y1 + 1)];
    await f.mouse.move(a.x, a.y); await f.mouse.down(); await f.mouse.move(b.x, b.y, { steps: 12 }); await f.mouse.up();
    const escolhidos = await f.evaluate(() => window.__cangaco.selecaoMilitar.length);
    if (escolhidos === 0) falhas.push('filme: a caixa nao escolheu ninguem');
    await f.waitForTimeout(700);
    const [de, para] = [await tela(t.x0 + 2, t.y1 + 3), await tela(t.x0 + 5, t.y1 + 3)];
    await f.mouse.move(de.x, de.y); await f.mouse.down({ button: 'right' }); await f.mouse.move(para.x, para.y, { steps: 10 }); await f.mouse.up({ button: 'right' });
    await f.waitForTimeout(3500);
    await f.keyboard.press('r');
    await f.mouse.move(de.x - 90, de.y - 60, { steps: 6 });
    await f.waitForTimeout(500);
    await f.keyboard.press('Escape');
    await f.waitForTimeout(3000);
    const gravacao = f.video();
    await f.close();
    renameSync(await gravacao.path(), path.join(pasta, 'filme.webm'));
    rmSync(provisorio, { recursive: true, force: true });
    filme = { arquivo: 'filme.webm', escolhidos, velocidade: 1 };
  }
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: RAIZ, encoding: 'utf8' }).trim();
  const limpa = execFileSync('git', ['status', '--short', '--', 'src', 'data', 'public'], { cwd: RAIZ, encoding: 'utf8' }).trim() === '';
  writeFileSync(path.join(pasta, 'vistas.json'), `${JSON.stringify({ commit, arvoreLimpa: limpa, navegador: jogo.versao, placa, janela: [1920, 1080], situacao: nome, semente: situacao.semente, cena, custo, filme, vistas: lista, erros: jogo.erros, falhas }, null, 2)}\n`);
  console.log(`vistas: ${lista.length} em ${path.relative(RAIZ, pasta)}; hash ${cena.hash}; custo ${JSON.stringify(custo)}; erros ${jogo.erros.length}`);
  if (falhas.length + jogo.erros.length > 0) { console.log([...falhas, ...jogo.erros.slice(0, 5)].join('\n')); process.exitCode = 1; }
} finally {
  await jogo.fechar();
}
