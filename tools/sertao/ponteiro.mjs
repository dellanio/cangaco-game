// K-TERRENO-MUNDO-DE-DEZ-MAPAS (aceite 3) — celula, tela e a mesma celula com o ponteiro de verdade, no build: centro e quinas da area
// util, tres zooms, painel aberto, caixa de selecao cruzando um morro, borda do mapa, e o ponto parado sob o cursor no zoom.
//   node tools/sertao/ponteiro.mjs [--saida docs/propostas/evidencias/mundo/ponteiro.json] [--placa rtx] [--mapas fase-01-pianco,...]
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const saida = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/mundo/ponteiro.json'));
const mapas = opcao('--mapas', 'fase-01-pianco,fase-04-boqueirao,fase-06-areia,fase-08-santa-rita').split(',');
const ZOOMS = [80, 44, 22];
/** Desvio, em fracao de celula, do centro para cada quina conferida. */
const QUINA = 0.42;

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const falhas = []; const linhas = [];
const conta = { conferidas: 0, erradas: 0 };
const afirmar = (certo, texto) => { if (!certo) falhas.push(texto); console.log(`${certo ? 'ok  ' : 'NAO '} ${texto}`); };
let placa = null;
try {
  for (const mapa of mapas) {
    const aba = await jogo.abrir(`?campanha=${mapa}&pausado`);
    placa ??= await lerPlaca(aba);
    await aba.keyboard.press('Escape');
    const ver = (f, a) => aba.evaluate(f, a);
    const quadro = () => ver(() => new Promise((r) => { window.requestAnimationFrame(() => window.requestAnimationFrame(() => r(true))); }));
    /** Os pontos da tela que mostram o mapa, no centro e perto das quatro quinas do que nao esta coberto, com a celula que o jogo diz. */
    const pontosUteis = () => ver((quina) => {
      const { palco } = window.__sertao; const canvas = palco.desenhista.domElement; const r = canvas.getBoundingClientRect();
      const livre = (x, y) => document.elementFromPoint(x, y) === canvas;
      const alvos = [[0.5, 0.5], [0.04, 0.05], [0.96, 0.05], [0.04, 0.95], [0.96, 0.95], [0.5, 0.05], [0.5, 0.95], [0.04, 0.5], [0.96, 0.5]];
      const lista = [];
      for (const [fx, fy] of alvos) {
        // anda da quina para o centro ate sair de baixo do painel
        for (let k = 0; k <= 20; k += 1) {
          const x = r.x + r.width * (fx + ((0.5 - fx) * k) / 20); const y = r.y + r.height * (fy + ((0.5 - fy) * k) / 20);
          if (!livre(x, y)) continue;
          const c = palco.celulaNaTela(x, y);
          if (c === null) continue;
          for (const [dx, dy] of [[0, 0], [-quina, -quina], [quina, -quina], [-quina, quina], [quina, quina]]) {
            const p = palco.telaDaCelula({ gx: c.gx + dx, gy: c.gy + dy });
            if (livre(p.x, p.y)) lista.push({ celula: c, x: p.x, y: p.y, altura: palco.mundo.alturas.em(c.gx + 0.5, c.gy + 0.5) });
          }
          break;
        }
      }
      return lista;
    }, QUINA);
    const conferir = async (onde) => {
      const pontos = await pontosUteis();
      let erradas = 0;
      for (const p of pontos) {
        await aba.mouse.move(p.x, p.y);
        const lida = await ver(() => window.__sertao.palco.celulaSobOMouse);
        conta.conferidas += 1;
        if (lida?.gx !== p.celula.gx || lida?.gy !== p.celula.gy) { erradas += 1; conta.erradas += 1; }
      }
      afirmar(pontos.length >= 25 && erradas === 0, `${mapa}, ${onde}: ${pontos.length} pontos, ${erradas} errados`);
      return { onde, pontos: pontos.length, erradas, alturas: [Math.min(...pontos.map((p) => p.altura)), Math.max(...pontos.map((p) => p.altura))].map((a) => Number(a.toFixed(2))) };
    };
    // os lugares mais dobrados do mapa em que se anda: e la que o clique erraria
    const lugares = await ver(() => {
      const { palco } = window.__sertao; const em = palco.mundo.alturas.em; const { x: w, y: h } = palco.mundo.ambiente.uMapa.value;
      const lista = [];
      for (let gy = 18; gy < h - 18; gy += 6) for (let gx = 24; gx < w - 24; gx += 6) {
        let min = 9; let max = -9; for (let dy = -4; dy <= 4; dy += 2) for (let dx = -4; dx <= 4; dx += 2) { const a = em(gx + dx, gy + dy); min = Math.min(min, a); max = Math.max(max, a); }
        lista.push({ gx, gy, dobra: max - min });
      }
      lista.sort((a, b) => b.dobra - a.dobra);
      return [lista[0], lista.find((l) => Math.abs(l.gx - lista[0].gx) + Math.abs(l.gy - lista[0].gy) > 40)];
    });
    const linha = { mapa, lugares, voltas: [], zoom: [], borda: null, painel: null, caixa: null };
    for (const lugar of lugares) for (const px of ZOOMS) {
      await ver((c) => { window.__sertao.palco.definirZoom(c.px); window.__sertao.palco.centrarEm(c); }, { ...lugar, px });
      await quadro();
      linha.voltas.push(await conferir(`${px} px em ${lugar.gx},${lugar.gy}`));
    }

    // ---------------------------------------------------------------- o zoom guarda o ponto sob o cursor
    /** O ponto do chao sob o pixel, em fracao de celula: anda ate a projecao cair nele. */
    const sob = (p) => ver(({ x, y }) => {
      const { palco } = window.__sertao; const px = palco.vista.pxPorCelula; const c = palco.celulaNaTela(x, y);
      if (c === null) return null;
      const f = { gx: c.gx, gy: c.gy };
      for (let i = 0; i < 60; i += 1) { const t = palco.telaDaCelula(f); f.gx += (x - t.x) / px; f.gy += ((y - t.y) / px / 0.788) * 0.7; }
      return f;
    }, p);
    const desvio = (f, p) => ver(({ alvo, x, y }) => { const t = window.__sertao.palco.telaDaCelula(alvo); return Math.hypot(t.x - x, t.y - y); }, { alvo: f, ...p });
    await ver((c) => { window.__sertao.palco.definirZoom(44); window.__sertao.palco.centrarEm(c); }, lugares[0]);
    await quadro();
    for (const [fx, fy] of [[0.5, 0.5], [0.3, 0.35], [0.7, 0.6]]) {
      const r = await ver(() => { const c = window.__sertao.palco.desenhista.domElement.getBoundingClientRect(); return { x: c.x, y: c.y, w: c.width, h: c.height }; });
      const p = { x: Math.round(r.x + r.w * fx), y: Math.round(r.y + r.h * fy) };
      await aba.mouse.move(p.x, p.y);
      const alvo = await sob(p);
      let pior = 0;
      for (const dy of [-120, -120, -120, 120, 120, 120, 120, -120]) { await aba.mouse.wheel(0, dy); await quadro(); pior = Math.max(pior, await desvio(alvo, p)); }
      linha.zoom.push({ em: p, piorDesvioPx: Number(pior.toFixed(3)) });
      afirmar(pior <= 1, `${mapa}: o zoom guarda o ponto sob o cursor (${pior.toFixed(3)} px)`);
    }

    // ---------------------------------------------------------------- a borda: fora do mapa nao ha celula, e a vista presa nao treme
    const borda = [];
    for (const quina of [{ gx: 0, gy: 0 }, { gx: 9999, gy: 9999 }]) {
      await ver((q) => { const { palco } = window.__sertao; palco.definirZoom(44); palco.centrarEm(q); }, quina);
      await quadro();
      const r = await ver(() => { const { palco } = window.__sertao; const c = palco.desenhista.domElement.getBoundingClientRect(); const u = palco.mundo.ambiente.uMapa.value; return { c: { x: c.x, y: c.y, w: c.width, h: c.height }, w: u.x, h: u.y }; });
      const nada = quina.gx === 0 ? { x: r.c.x + 20, y: r.c.y + r.c.h * 0.5 } : { x: r.c.x + r.c.w - 20, y: r.c.y + r.c.h * 0.5 };
      await aba.mouse.move(nada.x, nada.y);
      const fora = await ver(() => ({ celula: window.__sertao.palco.celulaSobOMouse, ferramenta: window.__cangaco.ferramentaAtiva }));
      afirmar(fora.celula === null, `${mapa}: fora do mapa nao ha celula (${JSON.stringify(fora.celula)})`);
      const antes = (await ver(() => JSON.parse(window.__cangaco.gravacao()).entradas.length));
      await aba.mouse.click(nada.x, nada.y, { button: 'right' });
      afirmar(await ver(() => JSON.parse(window.__cangaco.gravacao()).entradas.length) === antes, `${mapa}: clicar fora do mapa nao manda nada`);
      const vistas = [];
      await aba.keyboard.down(quina.gx === 0 ? 'ArrowLeft' : 'ArrowRight');
      for (let i = 0; i < 8; i += 1) { await quadro(); vistas.push(await ver(() => [window.__sertao.palco.vista.x, window.__sertao.palco.vista.z])); }
      await aba.keyboard.up(quina.gx === 0 ? 'ArrowLeft' : 'ArrowRight');
      const parada = vistas.every((v) => v[0] === vistas[0][0] && v[1] === vistas[0][1]);
      afirmar(parada, `${mapa}: a vista presa na borda nao treme`);
      borda.push({ quina, fora: fora.celula, parada });
    }
    linha.borda = borda;

    // ---------------------------------------------------------------- com o painel do predio aberto
    const casa = await ver(() => {
      const j = window.__sertao; const e = j.estado();
      const p = e.predios.ordem.map((id) => e.predios.porId[id]).find((q) => q.lado === j.lado && q.tipo === 'storehouse');
      j.palco.definirZoom(44); j.palco.centrarEm({ gx: p.gx + 1, gy: p.gy + 1 });
      return { id: p.id, gx: p.gx + 1, gy: p.gy + 1 };
    });
    await quadro();
    const noTelhado = await ver((c) => window.__sertao.palco.telaDaCelula(c), casa);
    await aba.mouse.move(noTelhado.x, noTelhado.y); await aba.mouse.down(); await aba.waitForTimeout(150); await aba.mouse.up(); await aba.waitForTimeout(200);
    const aberto = await ver(() => document.querySelector('#painel-predio')?.hidden === false);
    afirmar(aberto, `${mapa}: o painel do armazem abriu`);
    const noPainel = await ver(() => { const r = document.querySelector('#painel-predio').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + Math.min(r.height / 2, 60) }; });
    await aba.mouse.move(noPainel.x, noPainel.y); await quadro();
    const sobOPainel = await ver(() => window.__sertao.palco.celulaSobOMouse);
    afirmar(sobOPainel === null, `${mapa}: o painel aberto nao deixa o cursor passar para o chao (${JSON.stringify(sobOPainel)})`);
    linha.painel = { aberto, sobOPainel, volta: await conferir('44 px com o painel aberto') };
    await aba.keyboard.press('Escape');

    // ---------------------------------------------------------------- a caixa que cruza um morro
    const fila = await ver(async () => {
      const j = window.__sertao; const s = j.estado(); const em = j.palco.mundo.alturas.em;
      const andavel = (gx, gy) => { const t = window.__cangacoPartida.terreno(gx, gy); return (t === 'terra' || t === 'grama' || t === 'areia') && s.recursos[`${gx},${gy}`] === undefined && !s.predios.ordem.some((id) => Math.abs(s.predios.porId[id].gx - gx) < 6 && Math.abs(s.predios.porId[id].gy - gy) < 6); };
      const { x: w, y: h } = j.palco.mundo.ambiente.uMapa.value;
      let melhor = null;
      for (let gy = 20; gy < h - 20; gy += 3) for (let gx = 26; gx < w - 26; gx += 3) {
        const lugares = []; for (let k = 0; k < 8; k += 1) lugares.push({ gx: gx + k, gy });
        if (!lugares.every((l) => andavel(l.gx, l.gy))) continue;
        const a = lugares.map((l) => em(l.gx + 0.5, l.gy + 0.5)); const dobra = Math.max(...a) - Math.min(...a);
        if (melhor === null || dobra > melhor.dobra) melhor = { lugares, dobra };
      }
      if (melhor === null) return null;
      const militar = s.unidades.ordem.map((id) => s.unidades.porId[id]).find((u) => u.lado === j.lado);
      const porId = { ...s.unidades.porId }; const ordem = [...s.unidades.ordem]; let n = s.proximoId; const ids = [];
      for (const l of melhor.lugares) { const id = `u${n}`; n += 1; porId[id] = { ...militar, id, tipo: 'militia', ...l, fsm: 'ocioso', fsmData: {} }; ordem.push(id); ids.push(id); }
      j.substituir({ ...s, proximoId: n, unidades: { porId, ordem } }); j.laco.avancar(1);
      j.palco.definirZoom(44); j.palco.centrarEm(melhor.lugares[4]);
      return { ...melhor, ids };
    });
    if (fila === null) falhas.push(`${mapa}: sem lugar para a fila no morro`);
    else {
      await quadro();
      const dentro = fila.lugares.slice(1, 7);
      const [a, b] = await ver((d) => { const { palco } = window.__sertao; const p = palco.telaDaCelula({ gx: d[0].gx - 0.5, gy: d[0].gy }); const q = palco.telaDaCelula({ gx: d.at(-1).gx + 0.5, gy: d[0].gy }); return [p, q]; }, dentro);
      const alto = 90;
      await aba.mouse.move(a.x, Math.min(a.y, b.y) - alto); await aba.mouse.down(); await aba.mouse.move(b.x, Math.max(a.y, b.y) + alto, { steps: 10 }); await aba.waitForTimeout(150); await aba.mouse.up(); await quadro();
      const escolhidas = await ver(() => window.__cangaco.selecaoMilitar);
      const esperadas = fila.ids.slice(1, 7);
      const certa = [...escolhidas].sort().join() === [...esperadas].sort().join();
      afirmar(certa, `${mapa}: a caixa sobre o morro (dobra ${fila.dobra.toFixed(2)}) pega os seis de dentro (${escolhidas.length})`);
      linha.caixa = { dobra: Number(fila.dobra.toFixed(2)), escolhidas: escolhidas.length, esperadas: esperadas.length, certa };
    }
    linhas.push(linha);
    await aba.close();
  }
} finally { await jogo.fechar(); }
falhas.push(...jogo.erros.slice(0, 5));
const git = (...a) => execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8' }).trim();
mkdirSync(path.dirname(saida), { recursive: true });
writeFileSync(saida, `${JSON.stringify({ commit: git('rev-parse', 'HEAD'), arvoreLimpa: git('status', '--short', '--', 'src', 'data', 'public') === '', placa, zooms: ZOOMS, quina: QUINA, ...conta, passou: falhas.length === 0, falhas, mapas: linhas }, null, 2)}\n`);
console.log(`ponteiro: ${conta.conferidas} pontos, ${conta.erradas} errados, ${falhas.length} falhas`);
if (falhas.length > 0) process.exitCode = 1;
