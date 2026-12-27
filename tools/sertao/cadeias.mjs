// K-TRANSPORTE-CADEIAS-FILMADAS — do insumo ao produto, na partida de verdade: um jogador automatico monta a vila inteira a partir do jogo livre,
// so com os comandos da pagina. Primeiro ele joga no Node, e dali saem os passos em que cada mercadoria foi feita, levada e recebida; depois a pagina
// joga a MESMA lista de comandos, do mesmo comeco, e e fotografada nesses passos. No fim os dois estados tem de ter o mesmo hash.
//   node tools/trava-de-testes.js node tools/sertao/cadeias.mjs [--saida docs/propostas/evidencias/cadeias] [--placa rtx] [--teto 45000]
//   --sem-tela: so a partida no Node, para acertar o plano.
// Precisa do build (`npm run build:sertao`).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirSim, andar, caderno, doCommit, fotografar, olhar, opcoes, sossegar } from './foto.mjs';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao, tem } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/cadeias'));
const quadros = path.join(RAIZ, 'test-output', 'cadeias');
const TETO = Number(opcao('--teto', '45000'));
const tema = JSON.parse(readFileSync(path.join(RAIZ, 'data', 'theme-sertao.json'), 'utf8'));

/** O que o jogador levanta. A pedreira vem primeiro: cada celula de rua custa uma pedra, e com tres obras abertas de uma vez a pedra do comeco acabava
 *  com a propria pedreira a uma pedra de ficar pronta. Dali em diante falta madeira, e por isso dois lenhadores, cada um com tres arvores ao alcance.
 *  O quartel fica por ultimo: antes dele, a arma pronta vai para o armazem. */
const PLANO = {
  obras: ['quarry', 'woodcutters', 'sawmill', 'quarry', 'woodcutters', 'farm', 'gold_mine', 'coal_mine', 'metallurgists', 'mill', 'bakery', 'inn', 'fishermans', 'wineyard', 'iron_mine', 'iron_smithy',
    'swine_farm', 'butchers', 'tannery', 'weapons_workshop', 'armory_workshop', 'farm', 'stables', 'weapon_smithy', 'armor_smithy', 'barracks'],
  serfs: 10, laborers: 5, tropas: [], atacarCom: null, atacarAte: null, obrasDeUmaVez: 2, veioMinimo: { gold_mine: 1, coal_mine: 1, iron_mine: 1, fishermans: 1 },
  encomendas: {},
};
/** Encomendas de uma vez so, sem repor: o veio de carvao ao pe da vila tem 45, e a fundicao, a forja e as duas casas de ferro bebem dele. */
const ENCOMENDAS = {
  weapons_workshop: { hand_axe: 3, lance: 3, longbow: 3 }, armory_workshop: { leather_armor: 3, wooden_shield: 3 },
  weapon_smithy: { sword: 1, pike: 1, crossbow: 1 }, armor_smithy: { iron_armor: 1, iron_shield: 1 },
};
/** Ferro que basta: um por arma de ferro, e folga para uma perna perdida. Feito esse tanto, a forja para, e o carvao que resta e das armas. */
const FERRO = 7;
/** Obra que so abre depois que estas mercadorias ja chegaram ao armazem: com a casa que as consome de pe, elas iriam direto para ela. */
const ESPERA = {
  butchers: ['pigs'], armory_workshop: ['leather'],
  barracks: ['hand_axe', 'lance', 'longbow', 'leather_armor', 'wooden_shield', 'sword', 'pike', 'crossbow', 'iron_armor', 'iron_shield', 'horses'],
};
/** As cadeias do aceite. O que esta em `fim` tambem e visto chegando ao armazem. */
const CADEIAS = {
  cuscuz: { elos: ['corn', 'flour', 'loaves'], fim: ['loaves'] }, cachaca: { elos: ['wine'], fim: ['wine'] },
  'carne-de-sol': { elos: ['corn', 'pigs', 'sausages'], fim: ['sausages'] }, peixe: { elos: ['fish'], fim: ['fish'] },
  couro: { elos: ['skins', 'leather'], fim: ['leather'] }, madeira: { elos: ['tree_trunk', 'timber'], fim: ['timber'] }, pedra: { elos: ['stone'], fim: ['stone'] },
  ouro: { elos: ['gold_ore', 'coal', 'gold'], fim: ['gold'] }, ferro: { elos: ['iron_ore', 'coal', 'iron'], fim: ['iron'] },
  'armas-de-madeira-e-couro': { elos: ['hand_axe', 'lance', 'longbow', 'leather_armor', 'wooden_shield'], fim: ['hand_axe', 'lance', 'longbow', 'leather_armor', 'wooden_shield'] },
  'armas-de-ferro': { elos: ['sword', 'pike', 'crossbow', 'iron_armor', 'iron_shield'], fim: ['sword', 'pike', 'crossbow', 'iron_armor', 'iron_shield'] },
  cavalos: { elos: ['corn', 'horses'], fim: ['horses'] },
};

const sim = await abrirSim();
const { gameData } = await sim.carregar('/src/sim/data/index.ts');
const { step } = await sim.carregar('/src/sim/tick.ts');
const { hashDoEstado } = await sim.carregar('/src/sim/hash-do-estado.ts');
const { estadoNovo } = await sim.carregar('/src/escolha-da-partida.ts');
const { ordensDaVila, lembrancaNova } = await sim.carregar('/tests/helpers/jogador-da-vila.ts');
const { pilhasDaCasa, vagasDoArmazem } = await sim.carregar('/src/three/sertao/predios/estoque.ts');
const { tilesDaPorta } = await sim.carregar('/src/sim/estradas.ts');
const { oficioDoPredio } = await sim.carregar('/src/three/sertao/predios/estado.ts');
const { salvar } = await sim.carregar('/src/sim/save.ts');

const MERCADORIAS = gameData.economia.mercadorias;
const FINAIS = new Set(Object.values(CADEIAS).flatMap((c) => c.fim));
const quemFaz = (m) => Object.entries(gameData.producao.receitas).filter(([, r]) => r !== undefined && r.sai[m] !== undefined).map(([id]) => id);

// ---------------------------------------------------------------- a partida no Node
/** As provas de cada mercadoria: feita e levada sao da mesma viagem, a que sai da casa de origem; recebida e a primeira entrega que a casa de destino
 *  mostra numa pilha (o armazem mostra quatro de cada vez, e o acougue gasta o bode na hora se estiver parado). */
/** Quem anda nas duas fileiras logo ao norte de uma casa fica atras do telhado dela: a foto espera quem leva sair dali. */
const atrasDeCasa = (u) => s.predios.ordem.some((id) => {
  const p = s.predios.porId[id]; const [largo] = gameData.predios.find((d) => d.id === p.tipo).tamanho;
  return u.gx >= p.gx - 1 && u.gx <= p.gx + largo && p.gy - u.gy >= 1 && p.gy - u.gy <= 2;
});
const maisPerto = (ticks, alvo) => ticks.reduce((a, b) => (Math.abs(b - alvo) < Math.abs(a - alvo) ? b : a), ticks[0] ?? alvo);
const provas = Object.fromEntries(MERCADORIAS.map((m) => [m, { feita: null, levada: null, recebida: null, armazem: null }]));
const cumprida = (m) => { const p = provas[m]; return p.feita !== null && p.levada !== null && p.recebida !== null && (!FINAIS.has(m) || p.armazem !== null); };
const comeco = estadoNovo({ modo: 'livre' });
let s = comeco;
const entradas = []; const recusas = {};
{
  const lembra = lembrancaNova(); const guardadas = new Set(); const encomendadas = new Set(); let ferro = 0; const viagens = new Map(); const colhendo = new Map(); const fez = new Map(); const vagas = new Map(); const trabalhou = new Map();
  while (s.tick < TETO && !MERCADORIAS.every(cumprida)) {
    const plano = { ...PLANO, obras: PLANO.obras.filter((t) => (ESPERA[t] ?? []).every((m) => guardadas.has(m))) };
    const ordens = ordensDaVila(s, gameData, plano, lembra).map((c) => ({ ...c, lado: 0 }));
    for (const id of s.predios.ordem) {
      const p = s.predios.porId[id]; const cota = ENCOMENDAS[p.tipo];
      if (p.estado !== 'completo') continue;
      if (cota !== undefined && !encomendadas.has(id)) { encomendadas.add(id); ordens.push({ type: 'SetProductionQuota', predio: id, cota, lado: 0 }); }
      if (p.tipo === 'iron_smithy' && ferro >= FERRO && !encomendadas.has(id)) { encomendadas.add(id); ordens.push({ type: 'SetBuildingPaused', predio: id, pausado: true, lado: 0 }); }
    }
    const antes = s;
    s = step(s, ordens, gameData);
    if (ordens.length > 0) entradas.push({ tick: s.tick, comandos: ordens });
    for (const id of s.predios.ordem) { const p = s.predios.porId[id]; if (p.tipo === 'storehouse') vagas.set(id, vagasDoArmazem(p, vagas.get(id) ?? [])); }
    for (const id of s.unidades.ordem) {
      const u = s.unidades.porId[id];
      if (u.fsm === 'colhendo') { const c = colhendo.get(id); colhendo.set(id, { de: c !== undefined && c.ate === s.tick - 1 ? c.de : s.tick, ate: s.tick, gx: u.gx, gy: u.gy }); }
      if (u.tipo !== 'serf') continue;
      const v = viagens.get(id); const carga = u.fsmData.carga ?? null;
      const t = u.fsmData.tarefa === undefined ? undefined : s.jobs.tarefas.porId[u.fsmData.tarefa];
      if (carga !== null && t !== undefined && (v === undefined || v.tarefa !== t.id)) viagens.set(id, { tarefa: t.id, serf: id, mercadoria: carga, origem: t.origem, destino: t.destino, saiu: s.tick, vistos: [] });
      else if (v !== undefined && t !== undefined && v.tarefa === t.id && !atrasDeCasa(u)) v.vistos.push(s.tick);
    }
    for (const e of s.events) {
      if (e.type === 'command-rejected') { const k = `${e.command}:${e.motivo}`; recusas[k] = (recusas[k] ?? 0) + 1; }
      if (e.type === 'goods-produced') {
        // com a saida cheia o produto fica pronto e espera a vaga: a foto da casa trabalhando e do fim do servico, e nao de antes do aviso
        if (e.mercadoria === 'iron') ferro += e.quantidade;
        const p = s.predios.porId[e.predio]; const c = p.ocupante === null ? undefined : colhendo.get(p.ocupante);
        const naRoca = c !== undefined && s.tick - c.ate < 600 && c.ate - c.de >= 8;
        fez.set(`${e.predio}:${e.mercadoria}`, naRoca ? { tick: Math.round((c.de + c.ate) / 2), quem: p.ocupante, predio: e.predio, gx: c.gx, gy: c.gy, saiu: s.tick } : { tick: Math.min(s.tick, (trabalhou.get(e.predio) ?? s.tick) + 1) - 12, quem: null, predio: e.predio, gx: p.gx + 1, gy: p.gy + 1, saiu: s.tick });
      }
      if (e.type !== 'task-completed') continue;
      const v = [...viagens.values()].find((x) => x.tarefa === e.tarefa);
      if (v === undefined) continue;
      viagens.delete(v.serf);
      const m = v.mercadoria; const prova = provas[m]; const origem = s.predios.porId[v.origem]; const destino = s.predios.porId[v.destino];
      if (origem === undefined || destino === undefined) continue;
      if (destino.tipo === 'storehouse') guardadas.add(m);
      const casa = { predio: v.destino, tipo: destino.tipo };
      if (prova.recebida === null && prova.levada !== null && pilhasDaCasa(destino, vagas.get(v.destino) ?? []).some((q) => q.mercadoria === m)) prova.recebida = { tick: s.tick + 1, de: origem.tipo, ...casa };
      if (!quemFaz(m).includes(origem.tipo) || s.tick - v.saiu < 24) continue;
      if (destino.tipo === 'storehouse' && prova.armazem === null && FINAIS.has(m)) {
        const conta = (q) => { const a = q.predios.porId[v.destino].estoque; return (a.entrada[m] ?? 0) + (a.saida[m] ?? 0); };
        const chegando = v.vistos.at(-1) ?? 0;
        prova.armazem = { tick: chegando > s.tick - 60 && chegando < s.tick ? chegando : s.tick - 6, chegou: s.tick, serf: v.serf, ...casa, antes: conta(antes), depois: conta(s) };
      }
      const feita = fez.get(`${v.origem}:${m}`);
      if (prova.levada !== null || feita === undefined || feita.saiu > v.saiu) continue;
      Object.assign(prova, { feita: { ...feita, tipo: origem.tipo }, levada: { tick: maisPerto(v.vistos, Math.round((v.saiu + s.tick) / 2)), serf: v.serf, de: origem.tipo, para: destino.tipo } });
    }
    // depois dos avisos: no passo em que a vaga abre a casa ja volta a contar como trabalhando
    for (const id of s.predios.ordem) if (oficioDoPredio(s, s.predios.porId[id]).dentro) trabalhou.set(id, s.tick);
  }
}
// a ultima pilha se ve um passo depois da entrega: a pagina joga esse passo, e o Node tambem
s = step(s, [], gameData);
const faltam = MERCADORIAS.filter((m) => !cumprida(m));
const predios = s.predios.ordem.map((id) => s.predios.porId[id]);
console.log(`Node: ${s.tick} passos, ${predios.filter((p) => p.estado === 'completo').length} casas prontas, ${entradas.length} entradas, recusas ${JSON.stringify(recusas)}`);
console.log(`faltam: ${faltam.map((m) => `${m} (${Object.entries(provas[m]).filter(([, v]) => v === null).map(([k]) => k).join(' ')})`).join(', ') || 'nenhuma'}`);
// a vila do fim, num save: e a cena da vila viva em `desempenho.mjs`
const guardarVila = (onde) => { mkdirSync(onde, { recursive: true }); writeFileSync(path.join(onde, 'vila.json'), salvar(s, gameData)); };
if (tem('--sem-tela')) {
  guardarVila(quadros);
  writeFileSync(path.join(quadros, 'partida.json'), JSON.stringify({ provas, recusas, predios: predios.map((p) => [p.tipo, p.estado, p.gx, p.gy, p.estoque]), entradas }, null, 1));
  await sim.fechar();
  process.exit(faltam.length === 0 ? 0 : 1);
}
const fimNoNode = { tick: s.tick, hash: hashDoEstado(s) };

// ---------------------------------------------------------------- a mesma partida na pagina
const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const { falhas, afirmar } = caderno();
const fotos = [];
try {
  rmSync(quadros, { recursive: true, force: true }); mkdirSync(quadros, { recursive: true }); mkdirSync(pasta, { recursive: true });
  afirmar(faltam.length === 0, `mercadorias sem viagem completa: ${faltam.join(', ') || 'nenhuma'}`);
  const aba = await jogo.abrir('?pausado');
  await sossegar(aba);
  const placa = await lerPlaca(aba);
  const hashInicial = await aba.evaluate(() => window.__sertao.hash());
  afirmar(hashInicial === hashDoEstado(comeco), `o comeco da pagina e o do Node: ${hashInicial}`);

  let proxima = 0; const portas = { conferidas: 0, tapadas: [] };
  /** Joga ate o passo pedido: cada comando entra no passo em que entrou no Node. Os ultimos passos vem quadro a quadro. */
  async function ate(tick) {
    const lote = [];
    while (proxima < entradas.length && entradas[proxima].tick <= tick) { lote.push(entradas[proxima]); proxima += 1; }
    await aba.evaluate(async ({ comandos, alvo }) => {
      const j = window.__sertao; let k = 0;
      const agora = () => j.estado().tick;
      while (agora() < alvo) {
        const proximo = comandos[k]?.tick ?? alvo + 1;
        if (proximo === agora() + 1) { for (const { lado: _l, ...c } of comandos[k].comandos) j.enviar(c); k += 1; j.laco.avancar(1); }
        else j.laco.avancar(Math.min(50, Math.min(proximo - 1, alvo) - agora()));
        if (agora() % 200 < 50) await new Promise((r) => { window.requestAnimationFrame(r); });
      }
    }, { comandos: lote, alvo: tick });
  }
  /** Nenhuma pilha desenhada no meio da porta de casa nenhuma, e nenhuma fora do lote da sua. */
  async function conferirPortas() {
    const { estado, pilhas } = await aba.evaluate(() => ({ estado: JSON.stringify(window.__sertao.estado().predios.porId), pilhas: window.__sertao.palco.mundo.estoque.aVista.map((p) => ({ ...p })) }));
    const porId = JSON.parse(estado);
    for (const q of pilhas) {
      const p = porId[q.predio]; if (p === undefined || p.estado !== 'completo') continue;
      portas.conferidas += 1;
      const [w, h] = gameData.predios.find((d) => d.id === p.tipo).tamanho;
      if (q.x < p.gx - 0.1 || q.x > p.gx + w + 0.1 || q.z < p.gy - 0.1 || q.z > p.gy + h + 0.06) portas.tapadas.push(`${p.tipo}: ${q.mercadoria} fora do lote`);
      // a faixa de entrada fica logo ao sul do lote: nenhuma pilha pisa nela
      if (tilesDaPorta(p, gameData).some((t) => q.x > t.gx && q.x < t.gx + 1 && q.z > t.gy + 0.06 && q.z < t.gy + 1)) portas.tapadas.push(`${p.tipo}: ${q.mercadoria} na faixa da porta`);
    }
  }

  const cenas = MERCADORIAS.flatMap((m) => Object.entries(provas[m]).filter(([, v]) => v !== null).map(([momento, v]) => ({ m, momento, ...v }))).sort((a, b) => a.tick - b.tick);
  const [W, H] = [440, 330];
  for (const c of cenas) {
    const passo = Math.max(1, c.tick - 3);
    if (passo > (await aba.evaluate(() => window.__sertao.estado().tick))) await ate(passo);
    const tickDaPagina = await aba.evaluate(() => window.__sertao.estado().tick);
    if (tickDaPagina < c.tick) {
      // os tres ultimos passos, um quadro por passo, ainda com os comandos da lista
      for (let t = tickDaPagina + 1; t <= c.tick; t += 1) {
        if (entradas[proxima]?.tick === t) { await aba.evaluate((l) => { for (const { lado: _l, ...x } of l) window.__sertao.enviar(x); }, entradas[proxima].comandos); proxima += 1; }
        await andar(aba, 1);
      }
    }
    // onde olhar: quem leva, quem colhe, ou a casa; o que se ve sai do estado da pagina, nao da lista
    const visto = await aba.evaluate(({ cena, tipoDaPilha }) => {
      const j = window.__sertao; const e = j.estado(); const { mundo } = j.palco;
      const id = cena.serf ?? cena.quem ?? null; const corpo = id === null ? undefined : mundo.gente.vivos.get(id);
      const casa = cena.predio === undefined ? undefined : mundo.predios.naTela.get(cena.predio);
      const pilha = mundo.estoque.aVista.find((q) => q.predio === cena.predio && q.mercadoria === tipoDaPilha);
      const foco = cena.momento === 'recebida' && pilha !== undefined ? { x: pilha.x, z: pilha.z } : corpo !== undefined ? { x: corpo.x1, z: corpo.z1 } : { x: casa?.cx ?? cena.gx, z: casa?.cz ?? cena.gy };
      return { tick: e.tick, carga: corpo?.carga ?? null, clipe: corpo?.nome ?? null, trabalha: casa?.anda ?? null, estadoDaCasa: casa?.estado ?? null, pilha: pilha?.n ?? 0, foco };
    }, { cena: c, tipoDaPilha: c.m });
    const nome = tema.mercadorias[c.m];
    if (c.momento === 'levada' || c.momento === 'armazem') afirmar(visto.carga === c.m, `${nome}, ${c.momento}: nas costas de ${c.serf} no passo ${visto.tick}: ${visto.carga}`);
    else if (c.momento === 'recebida') afirmar(visto.pilha > 0, `${nome}: pilha de ${visto.pilha} em ${tema.predios[c.tipo].nome} no passo ${visto.tick}`);
    else afirmar(c.quem !== null ? visto.clipe !== null && !/parado|andar$/.test(visto.clipe) : visto.trabalha === true, `${nome}: feita em ${tema.predios[c.tipo].nome} no passo ${visto.tick} (${visto.clipe ?? `casa ${visto.trabalha ? 'trabalhando' : 'parada'}`})`);
    await olhar(aba, { gx: visto.foco.x - 0.5, gy: visto.foco.z - 0.5 - (c.momento === 'levada' ? 0 : 0.4), px: 80 });
    const meio = await aba.evaluate(() => { const r = document.querySelector('#jogo canvas').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const arquivo = path.join(quadros, `${c.m}-${c.momento}.jpg`);
    const f = await fotografar(aba, arquivo, { clip: { x: Math.round(meio.x - W / 2), y: Math.round(meio.y - H / 2), width: W, height: H } });
    afirmar(f.semModelo.length === 0, `${c.m}-${c.momento}: sem modelo ${f.semModelo.join() || 'nenhum'}`);
    fotos.push({ mercadoria: c.m, momento: c.momento, tick: f.tick, hash: f.hash, clima: f.clima, casa: c.tipo ?? `${c.de} > ${c.para}`, visto, camera: f.camera, arquivo });
    await conferirPortas();
  }
  await ate(fimNoNode.tick);
  const fimNaPagina = await aba.evaluate(() => ({ tick: window.__sertao.estado().tick, hash: window.__sertao.hash() }));
  afirmar(fimNaPagina.tick === fimNoNode.tick && fimNaPagina.hash === fimNoNode.hash, `a pagina e o Node jogaram a mesma partida: passo ${fimNaPagina.tick}, ${fimNaPagina.hash} e ${fimNoNode.hash}`);
  afirmar(portas.conferidas > 100 && portas.tapadas.length === 0, `${portas.conferidas} pilhas conferidas, fora do lugar: ${[...new Set(portas.tapadas)].slice(0, 5).join(', ') || 'nenhuma'}`);

  // ---------------------------------------------------------------- uma tira por cadeia, do insumo ao produto
  const folha = await jogo.navegador.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  const DIZ = { feita: 'feita em', levada: 'levada', recebida: 'recebida em', armazem: 'a caminho do armazém' };
  const tiras = [];
  for (const [cadeia, { elos }] of Object.entries(CADEIAS)) {
    const linhas = elos.map((m) => {
      const celulas = fotos.filter((f) => f.mercadoria === m).sort((a, b) => a.tick - b.tick).map((f) => {
        const onde = f.momento === 'levada' || f.momento === 'armazem' ? '' : ` ${tema.predios[f.casa]?.nome ?? ''}`;
        return `<figure><img src="data:image/jpeg;base64,${readFileSync(f.arquivo).toString('base64')}"><figcaption>${DIZ[f.momento]}${onde} · passo ${f.tick}</figcaption></figure>`;
      }).join('');
      return `<section><h2>${tema.mercadorias[m]}</h2><div>${celulas}</div></section>`;
    }).join('');
    await folha.setContent(`<!doctype html><meta charset="utf8"><style>body{margin:0;padding:12px;background:#2a221b;color:#f1dfb9;font:15px system-ui;width:max-content}h2{margin:8px 0 4px;font-size:18px}section>div{display:flex;gap:8px}figure{margin:0}img{display:block;width:330px}figcaption{padding:3px 0}</style>${linhas}`);
    const f = `cadeia-${cadeia}.jpg`;
    await folha.locator('body').screenshot({ path: path.join(pasta, f), type: 'jpeg', quality: 86 });
    tiras.push({ arquivo: f, cadeia, elos, momentos: elos.map((m) => fotos.filter((x) => x.mercadoria === m).map((x) => ({ momento: x.momento, tick: x.tick, hash: x.hash }))) });
  }
  await folha.close();
  guardarVila(pasta);
  afirmar(jogo.erros.length === 0, `erros do navegador: ${jogo.erros.slice(0, 3).join(' | ') || 'nenhum'}`);
  writeFileSync(path.join(pasta, 'cadeias.json'), `${JSON.stringify({
    ...doCommit(), navegador: jogo.versao, placa, semente: comeco.rng.seed, plano: PLANO, hashInicial, fim: fimNaPagina, fimNoNode, casas: predios.filter((p) => p.estado === 'completo').length, mercadorias: MERCADORIAS.length - faltam.length,
    recusas, portas: { conferidas: portas.conferidas, tapadas: [...new Set(portas.tapadas)] }, tiras,
    fotos: fotos.map(({ arquivo: _a, ...f }) => f), falhas, erros: jogo.erros,
  }, null, 2)}\n`);
  if (falhas.length > 0) process.exitCode = 1;
} finally { await jogo.fechar(); await sim.fechar(); }
