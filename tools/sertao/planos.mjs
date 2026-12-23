// K-TELA-PLANOS-NO-CHAO — o percurso da estrada no build, com o mouse: a rua marcada nos tres estados, a roca marcada, a recusa no lugar e a
// planta sobre terra que ninguem viu. As fotos levam ao lado o estado que o jogo mostrava.
//   node tools/trava-de-testes.js node tools/sertao/planos.mjs [--saida docs/propostas/evidencias/mundo/planos]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { andar, caderno, doCommit, fotografar, olhar, opcoes, sossegar } from './foto.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/mundo/planos'));
const { falhas, afirmar } = caderno();
mkdirSync(pasta, { recursive: true });
const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const fotos = []; let placa = null;
try {
  const aba = await jogo.abrir('?recorte&pausado&semente=1');
  placa = await lerPlaca(aba);
  await sossegar(aba);
  const ver = (f, a) => aba.evaluate(f, a);
  const tela = (gx, gy) => ver((t) => window.__sertao.palco.telaDaCelula(t), { gx, gy });
  const foto = async (nome) => { fotos.push(await fotografar(aba, path.join(pasta, `${nome}.jpg`))); };
  const quantos = () => ver(() => window.__sertao.palco.mundo.planos.quantos);
  const arrastar = async (a, b) => { const [p, q] = [await tela(...a), await tela(...b)]; await aba.mouse.move(p.x, p.y); await aba.waitForTimeout(60); await aba.mouse.down(); await aba.mouse.move(q.x, q.y, { steps: 6 }); await aba.waitForTimeout(80); await aba.mouse.up(); await aba.waitForTimeout(60); };
  const apertar = async (s) => { const p = await ver((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, l: r.width }; }, s); if (p.l === 0) throw new Error(`planos: ${s} escondido`); await aba.mouse.move(p.x, p.y); await aba.mouse.down(); await aba.waitForTimeout(150); await aba.mouse.up(); await aba.waitForTimeout(60); };

  // a rua: marcada, com pedra, com o obreiro batendo, pronta
  await olhar(aba, { gx: 35, gy: 37, px: 80 });
  await aba.keyboard.press('r');
  await arrastar([33, 35], [33, 38]);
  await aba.keyboard.press('Escape');
  afirmar(await quantos() === 0, 'antes do passo nada foi marcado: quem marca e a regra');
  await andar(aba, 1);
  const marcadas = () => ver(() => Object.keys(window.__sertao.estado().estradasPlanejadas).filter((k) => k.startsWith('33,')));
  afirmar((await marcadas()).length === 4 && await quantos() >= 4, `no passo seguinte as quatro celulas aparecem (${await quantos()} marcas)`);
  await foto('rua-1-marcada');
  const estagios = () => ver(async () => {
    const e = window.__sertao.estado();
    const pedras = Object.keys(e.pedraNoCanteiro ?? {}).filter((k) => k.startsWith('33,')).length;
    const batendo = e.unidades.ordem.map((id) => e.unidades.porId[id]).filter((u) => u.fsm === 'martelando' && e.jobs.tarefas.porId[u.fsmData.tarefa]?.tipo === 'assentar-estrada').length;
    return { tick: e.tick, pedras, batendo, faltam: Object.keys(e.estradasPlanejadas).filter((k) => k.startsWith('33,')).length };
  });
  let [comPedra, comObreiro] = [false, false];
  let e = await estagios();
  for (let i = 0; i < 260 && e.faltam > 0; i += 1) {
    await andar(aba, 5); e = await estagios();
    if (!comPedra && e.pedras > 0 && e.batendo === 0) { comPedra = true; await foto('rua-2-com-pedra'); }
    if (!comObreiro && e.batendo > 0) { await andar(aba, 8); comObreiro = true; await foto('rua-3-obreiro-batendo'); }
  }
  afirmar(comPedra, 'a rua passou pelo estado com pedra entregue'); afirmar(comObreiro, 'e pelo obreiro batendo');
  afirmar(e.faltam === 0, `a rua ficou pronta no passo ${e.tick}`);
  await andar(aba, 1);
  afirmar(await quantos() === 0, 'pronta, a marca sai do chao');
  await foto('rua-4-pronta');

  // a roca: milho deitado, cana em pe
  for (const [cultura, gx] of [['corn', 29], ['grapes', 36]]) { await apertar(`[data-ferramenta="campo-${cultura}"]`); await arrastar([gx, 39], [gx + 3, 39]); }
  await aba.keyboard.press('Escape');
  await andar(aba, 1);
  await olhar(aba, { gx: 34, gy: 39, px: 80 });
  const campos = await ver(() => Object.values(window.__sertao.estado().camposPlanejados));
  afirmar(campos.includes('corn') && campos.includes('grapes'), `duas culturas marcadas (${campos.join()})`);
  await foto('roca-marcada');

  // a recusa: o lote pedido sobre a roca de milho
  await apertar('.subaba[data-grupo="comida"]');
  await olhar(aba, { gx: 27, gy: 36, px: 60 });
  await apertar('[data-predio="bakery"]');
  const p = await tela(25, 35);
  await aba.mouse.move(p.x, p.y); await aba.waitForTimeout(80); await aba.mouse.down(); await aba.waitForTimeout(80); await aba.mouse.up();
  await aba.keyboard.press('Escape');
  await ver(() => { window.__sertao.laco.avancar(1); });
  await aba.waitForTimeout(250);
  const aviso = await ver(() => window.__sertao.palco.avisoNoChao);
  afirmar(aviso !== null && /ro[cç]a/i.test(aviso), `a recusa diz o motivo no lugar ("${aviso}")`);
  await foto('recusa-no-lugar');
  await aba.waitForTimeout(3200);
  afirmar(await ver(() => window.__sertao.palco.avisoNoChao) === null, 'e o aviso se apaga sozinho');

  // terra que ninguem viu: ambar, sem dizer o que ha
  await apertar('[data-predio="bakery"]');
  // a primeira celula a leste da vila com o lote inteiro fora do que ja foi descoberto
  const escuro = await ver(() => {
    const j = window.__sertao; const bits = j.estado().descoberto['0']; const largura = j.palco.mundo.ambiente.uMapa.value.x;
    const sei = (x, y) => { const i = y * largura + x; return (((bits[i >>> 5] ?? 0) >>> (i & 31)) & 1) === 1; };
    for (let gx = 44; gx < largura - 4; gx += 1) if (![0, 1, 2].some((dx) => [0, 1, 2, 3].some((dy) => sei(gx + dx, 33 + dy)))) return gx;
    return null;
  });
  await olhar(aba, { gx: escuro - 3, gy: 34, px: 44 });
  const q = await tela(escuro, 33);
  await aba.mouse.move(q.x, q.y); await aba.waitForTimeout(150);
  const previa = await ver(() => { const s = window.__sertao.palco.mundo.sinais.previa; return s === null ? null : { cabe: s.cabe, motivo: s.motivo, incerto: s.incerto }; });
  afirmar(previa !== null && previa.incerto && previa.motivo === null, `sobre terra nunca vista a tela so avisa (${JSON.stringify(previa)})`);
  await foto('planta-em-terra-nunca-vista');
  afirmar(jogo.erros.length === 0, `console limpo (${jogo.erros.slice(0, 2).join(' | ')})`);
} catch (erro) { afirmar(false, `parou: ${erro.message}`); }
await jogo.fechar();
writeFileSync(path.join(pasta, 'planos.json'), `${JSON.stringify({ passou: falhas.length === 0, ...doCommit(), placa, fotos, falhas }, null, 2)}\n`);
console.log(falhas.length === 0 ? `planos: ok, ${fotos.length} fotos` : `planos: ${falhas.length} falha(s)`);
process.exitCode = falhas.length === 0 ? 0 : 1;
