// K-ENTREGA-CAMPANHA-PELA-INTERFACE — a mao do jogador automatico: cada comando vira gesto de mouse e tecla na pagina de verdade.
// Aqui se le a tela e se aperta; nenhuma ordem entra no jogo por dentro. O zoom e a roda, a camera e o minimapa, a tropa e caixa ou
// Shift+clique, a rua e o arrasto. Quem decide o que fazer e a estrategia (`tests/helpers/estrategias-da-campanha.ts`).

/** `CLAUDE.md` §8: o botao fica apertado entre quadros, para um redesenho sob o dedo aparecer. */
const SEGURAR_MS = 150;
export const ZOOM = { min: 22, perto: 44 };
/** O respiro entre o que se quer ver e as ilhas da HUD, em pixels. */
const RESPIRO = 24;
/** Cada celula aparece mais baixa que larga: a camera olha de cima com 52 graus. */
const ACHATA = 0.79;
const PASSOS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

/** `caixaDeTipo` e `posicaoDaUnidade` sao as mesmas funcoes que a tela usa: a mao precisa saber onde cada coisa esta desenhada. */
export function criarMao(aba, { dados, caixaDeTipo, posicaoDaUnidade, ehMilitar, lado = 0 }) {
  const ver = (f, a) => aba.evaluate(f, a);
  const quadro = () => ver(() => new Promise((r) => { window.requestAnimationFrame(() => window.requestAnimationFrame(() => r(true))); }));
  const mundo = dados.terreno.tilePx;

  const pausado = () => ver(() => window.__sertao.laco.pausado);
  async function pausar(quer) {
    if (await pausado() === quer) return;
    await aba.keyboard.press('p');
    if (await pausado() !== quer) throw new Error(`mao: a tecla P nao deixou o jogo ${quer ? 'parado' : 'andando'}`);
  }

  /** Onde cada celula aparece, e se o mapa e o que esta debaixo do ponteiro ali. */
  const onde = (celulas) => ver((lista) => {
    const { palco } = window.__sertao; const canvas = palco.desenhista.domElement;
    return lista.map((c) => { const p = palco.telaDaCelula(c); return { x: p.x, y: p.y, livre: document.elementFromPoint(p.x, p.y) === canvas }; });
  }, celulas);
  /** O meio do corpo de cada unidade: e ali que o jogador mira. */
  const corpos = (unidades) => ver((lista) => {
    const { palco } = window.__sertao; const canvas = palco.desenhista.domElement;
    const meio = (Math.cos((palco.vista.inclinacao * Math.PI) / 180) * palco.vista.pxPorCelula) / 2;
    return lista.map((u) => { const p = palco.telaDaCelula(u); const y = p.y - meio; return { id: u.id, x: p.x, y, livre: document.elementFromPoint(p.x, y) === canvas }; });
  }, unidades);
  const lugares = (s, unidades) => unidades.map((u) => { const p = posicaoDaUnidade(s, u); return { id: u.id, gx: p.gx, gy: p.gy }; });

  async function clicar(p, { botao = 'left', shift = false } = {}) {
    await aba.mouse.move(p.x, p.y);
    if (shift) await aba.keyboard.down('Shift');
    await aba.mouse.down({ button: botao });
    await aba.mouse.up({ button: botao });
    if (shift) await aba.keyboard.up('Shift');
  }

  // ---------------------------------------------------------------- a camera
  async function centrar(c) {
    const m = await ver(() => {
      const e = document.querySelector('#minimapa canvas'); const r = e.getBoundingClientRect();
      return { x: r.x + e.clientLeft, y: r.y + e.clientTop, px: Number(e.dataset.pxPorTile), x0: Number(e.dataset.x0), y0: Number(e.dataset.y0) };
    });
    await aba.mouse.click(m.x + m.x0 + (c.gx + 0.5) * m.px, m.y + m.y0 + (c.gy + 0.5) * m.px);
  }
  async function zoom(quer) {
    for (let i = 0; i < 24; i += 1) {
      const t = await ver(() => { const { palco } = window.__sertao; const r = palco.desenhista.domElement.getBoundingClientRect(); return { px: palco.vista.pxPorCelula, x: r.x + r.width / 2, y: r.y + r.height * 0.4 }; });
      const passo = Math.log(quer / t.px) / Math.log(1.14);
      // no fim do curso a roda para num numero exato
      if (quer === ZOOM.min ? t.px === ZOOM.min : Math.abs(passo) < 0.6) return;
      await aba.mouse.move(t.x, t.y);
      // os dentes da roda que faltam, de uma vez, como quem gira ate chegar; depois se olha onde parou
      const dentes = Math.max(1, quer === ZOOM.min ? Math.ceil(Math.abs(passo)) : Math.round(Math.abs(passo)));
      for (let k = 0; k < dentes; k += 1) await aba.mouse.wheel(0, passo > 0 ? -120 : 120);
      await quadro();
    }
  }
  /** Poe as celulas a vista, sem nada da moldura por cima. Longe demais uma da outra, afasta ate caber. */
  async function enquadrar(celulas, { perto = ZOOM.perto } = {}) {
    const xs = celulas.map((c) => c.gx); const ys = celulas.map((c) => c.gy);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    // o que sobra do mapa entre as ilhas: o minimapa a esquerda, as abas a direita, os recursos em cima, a mesa embaixo
    const t = await ver((respiro) => {
      const m = window.__sertao.palco.desenhista.domElement.getBoundingClientRect();
      const ilha = (id) => { const e = document.getElementById(id); return e === null || !e.checkVisibility() ? null : e.getBoundingClientRect(); };
      const [x0, x1] = [Math.max(m.left, ilha('minimapa')?.right ?? 0) + respiro, Math.min(m.right, ilha('abas')?.left ?? m.right) - respiro];
      const [y0, y1] = [Math.max(m.top, ilha('barra-rapida')?.bottom ?? 0) + respiro, Math.min(m.bottom, ilha('corpo-aba')?.top ?? m.bottom) - respiro];
      return { w: x1 - x0, h: y1 - y0, dx: (m.left + m.right - x0 - x1) / 2, dy: (m.top + m.bottom - y0 - y1) / 2 };
    }, RESPIRO);
    const px = Math.max(ZOOM.min, Math.min(perto, t.w / (x1 - x0 + 2), t.h / ((y1 - y0 + 2) * ACHATA)));
    await zoom(px);
    const meio = { gx: (x0 + x1) / 2, gy: (y0 + y1) / 2 };
    const [anda, desce] = [t.dx / px, t.dy / px / ACHATA];
    let pontos = [];
    for (const [dx, dy] of [[anda, desce], [0, 0], [anda + 6, desce], [anda - 6, desce], [anda, desce + 5], [anda, desce - 5]]) {
      await centrar({ gx: meio.gx + dx, gy: meio.gy + dy });
      pontos = await onde(celulas);
      if (pontos.every((p) => p.livre)) return pontos;
    }
    throw new Error(`mao: ${pontos.filter((p) => !p.livre).length} de ${celulas.length} pontos ficaram cobertos em ${Math.round(meio.gx)},${Math.round(meio.gy)}`);
  }

  // ---------------------------------------------------------------- a mao vazia e a selecao
  const naMao = async () => { await quadro(); return ver(() => ({ tropa: [...window.__cangaco.selecaoMilitar], ferramenta: window.__cangaco.ferramentaAtiva })); };
  const doJogador = (s) => s.unidades.ordem.map((id) => s.unidades.porId[id]).filter((u) => u !== undefined && u.lado === lado && ehMilitar(u.tipo));
  function ocupadas(s) {
    const cheias = new Set();
    for (const id of s.predios.ordem) {
      const p = s.predios.porId[id]; const c = caixaDeTipo(p.tipo, p.gx, p.gy, dados);
      if (c !== null) for (let y = c.y0; y < c.y1; y += 1) for (let x = c.x0; x < c.x1; x += 1) cheias.add(`${x},${y}`);
    }
    for (const id of s.unidades.ordem) { const u = s.unidades.porId[id]; for (let y = -2; y <= 2; y += 1) for (let x = -1; x <= 1; x += 1) cheias.add(`${u.gx + x},${u.gy + y}`); }
    return cheias;
  }
  /** Larga a ferramenta, o painel e a tropa: Esc, e um clique no chao vazio. */
  async function largar(s) {
    await aba.keyboard.press('Escape');
    if ((await naMao()).tropa.length === 0) return;
    const cheias = ocupadas(s);
    const centro = await ver(() => ({ gx: Math.floor(window.__sertao.palco.vista.x), gy: Math.floor(window.__sertao.palco.vista.z) }));
    const vazias = [];
    for (let r = 1; r < 14 && vazias.length < 30; r += 2) for (const [dx, dy] of PASSOS) { const c = { gx: centro.gx + dx * r, gy: centro.gy + dy * r }; if (!cheias.has(`${c.gx},${c.gy}`)) vazias.push(c); }
    for (const p of (await onde(vazias)).filter((q) => q.livre)) {
      await clicar(p);
      if ((await naMao()).tropa.length === 0) return;
    }
    throw new Error('mao: nao achei chao vazio para largar a tropa');
  }
  const mesmos = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  /** Deixa na mao exatamente estes soldados: numa caixa, quando ela nao pega mais ninguem; senao um a um, com Shift. */
  async function escolher(s, ids) {
    const vivos = ids.filter((id) => s.unidades.porId[id] !== undefined);
    if (vivos.length === 0) throw new Error('mao: ninguem para escolher');
    if (mesmos((await naMao()).tropa, vivos)) return;
    await largar(s);
    const todos = lugares(s, doJogador(s));
    const quero = todos.filter((u) => vivos.includes(u.id));
    let juntos = true;
    try { await enquadrar(quero); } catch { juntos = false; }
    if (juntos) {
      const p = await corpos(todos);
      const dentro = p.filter((q) => vivos.includes(q.id));
      const [x0, x1, y0, y1] = [Math.min(...dentro.map((q) => q.x)) - 9, Math.max(...dentro.map((q) => q.x)) + 9, Math.min(...dentro.map((q) => q.y)) - 9, Math.max(...dentro.map((q) => q.y)) + 9];
      const intrusos = p.some((q) => !vivos.includes(q.id) && q.x >= x0 - 2 && q.x <= x1 + 2 && q.y >= y0 - 2 && q.y <= y1 + 2);
      const quinas = await ver((l) => l.every((c) => document.elementFromPoint(c.x, c.y) === window.__sertao.palco.desenhista.domElement), [{ x: x0, y: y0 }, { x: x1, y: y1 }]);
      if (!intrusos && quinas) {
        await aba.mouse.move(x0, y0);
        await aba.mouse.down();
        await aba.mouse.move(x1, y1, { steps: 4 });
        await aba.mouse.up();
        if (mesmos((await naMao()).tropa, vivos)) return;
        await largar(s);
      }
    }
    for (const u of quero) {
      let [p] = await corpos([u]);
      if (!p.livre) { await enquadrar([u]); [p] = await corpos([u]); }
      await clicar(p, { shift: true });
    }
    const { tropa } = await naMao();
    // dois soldados no mesmo lugar do desenho: um clique pega sempre o mesmo. Quase todos ja e uma ordem que vale
    if (tropa.length < vivos.length * 0.8) throw new Error(`mao: escolhi ${tropa.length} de ${vivos.length} soldados`);
  }

  // ---------------------------------------------------------------- os paineis
  /** Aperta um botao da moldura como o dedo: 150 ms, com o jogo andando. */
  async function apertar(seletor, { shift = false } = {}) {
    // o painel se redesenha com o jogo andando: o dedo mira um lugar da tela, e nao um no da pagina, que pode ja ser outro no quadro seguinte
    const onde = () => ver((s) => {
      const e = document.querySelector(s);
      if (e === null || !e.checkVisibility({ visibilityProperty: true })) return null;
      const r = e.getBoundingClientRect(); const x = r.x + r.width / 2; const y = r.y + r.height / 2;
      const q = document.elementFromPoint(x, y);
      let lista = e.parentElement;
      while (lista !== null && !(/(auto|scroll)/.test(window.getComputedStyle(lista).overflowY) && lista.scrollHeight > lista.clientHeight + 1)) lista = lista.parentElement;
      const l = lista?.getBoundingClientRect();
      return { x, y, livre: q !== null && e.contains(q), lista: l === undefined ? null : { x: l.x + l.width / 2, y: l.y + l.height / 2 }, por: q === null ? 'nada' : `${q.tagName}#${q.id}` };
    }, seletor);
    const ate = Date.now() + 8000;
    let p = await onde();
    while (p === null || !p.livre) {
      if (Date.now() > ate) throw new Error(`mao: ${seletor} ${p === null ? 'nao apareceu' : `esta coberto por ${p.por}`}`);
      // fora da janela da lista: rola a roda por cima dela, como quem procura
      if (p !== null && p.lista !== null) { await aba.mouse.move(p.lista.x, p.lista.y); await aba.mouse.wheel(0, p.y > p.lista.y ? 60 : -60); }
      await quadro();
      p = await onde();
    }
    await aba.mouse.move(p.x, p.y);
    if (shift) await aba.keyboard.down('Shift');
    await aba.mouse.down();
    await aba.waitForTimeout(SEGURAR_MS);
    await aba.mouse.up();
    if (shift) await aba.keyboard.up('Shift');
  }
  function lote(p) {
    const c = caixaDeTipo(p.tipo, p.gx, p.gy, dados); const lista = [];
    for (let gy = c.y0; gy < c.y1; gy += 1) for (let gx = c.x0; gx < c.x1; gx += 1) lista.push({ gx, gy });
    return lista;
  }
  /** Das celulas do predio, a que o clique acerta: a vista e sem soldado na frente. */
  async function celulaDoPredio(p, s) {
    const celulas = lote(p);
    const pontos = await enquadrar(celulas);
    const gente = await ver(({ lista, tile }) => lista.map((c) => window.__sertao.palco.unidadesNoPonto({ x: (c.gx + 0.5) * tile, y: (c.gy + 0.5) * tile })), { lista: celulas, tile: mundo });
    const i = pontos.findIndex((q, k) => q.livre && gente[k].every((id) => !ehMilitar(s.unidades.porId[id]?.tipo)));
    if (i < 0) throw new Error(`mao: nenhum lugar livre para clicar em ${p.tipo}`);
    return pontos[i];
  }
  async function abrirPredio(s, id) {
    const p = s.predios.porId[id];
    if (p === undefined) throw new Error(`mao: o predio ${id} nao existe mais`);
    const aberto = () => ver(() => document.querySelector('#painel-predio')?.dataset.predioAberto ?? null);
    await largar(s);
    await clicar(await celulaDoPredio(p, s));
    await quadro();
    if (await aberto() !== id) throw new Error(`mao: cliquei em ${p.tipo} e abriu ${String(await aberto())}`);
    // o botao do painel solta o jogo, e a partida pode acabar ali: a foto do fim pede o afastamento maximo
    await zoom(ZOOM.min);
  }
  /** Botao de painel se aperta com o jogo andando; depois, para de novo. */
  async function noPainel(seletor, opcoes) {
    await pausar(false);
    try { await apertar(seletor, opcoes); } finally { await pausar(true); }
  }
  /** Os botoes de mais e menos ate o numero pedido: Shift+clique anda dez. O numero so muda no passo seguinte, e por isso se espera por ele. */
  async function encomendar(mercadoria, quer) {
    const linha = `#painel-predio [data-encomenda="${mercadoria}"]`;
    const falta = () => ver((l) => Number(document.querySelector(l)?.dataset.falta ?? NaN), linha);
    for (let i = 0; i < 24; i += 1) {
      const tem = await falta();
      // a oficina trabalha enquanto se clica: uma a menos e a que acabou de sair
      if (tem === quer || (quer > 1 && tem === quer - 1)) return;
      if (Number.isNaN(tem)) throw new Error(`mao: o painel nao encomenda ${mercadoria}`);
      await pausar(false);
      try {
        await apertar(`${linha} [data-feira-controle="${quer > tem ? 'mais' : 'menos'}"]`, { shift: Math.abs(quer - tem) >= 10 });
        await aba.waitForFunction(({ l, antes }) => Number(document.querySelector(l)?.dataset.falta ?? NaN) !== antes, { l: linha, antes: tem }, { timeout: 4000 });
      } finally { await pausar(true); }
    }
    throw new Error(`mao: a encomenda de ${mercadoria} nao chegou a ${quer}`);
  }
  async function abaDeConstruir(s) {
    await largar(s);
    await apertar('#abas [data-aba="construir"]');
  }

  // ---------------------------------------------------------------- os gestos no mapa
  async function comFerramenta(nome, gesto) {
    const { ferramenta } = await naMao();
    if (ferramenta !== nome) throw new Error(`mao: queria a ferramenta ${nome}, e a mao tem ${String(ferramenta)}`);
    try { await gesto(); } finally { await aba.keyboard.press('Escape'); }
  }
  async function arrastar(celulas) {
    const pontos = await enquadrar(celulas);
    await aba.mouse.move(pontos[0].x, pontos[0].y);
    await aba.mouse.down();
    for (const p of pontos.slice(1)) await aba.mouse.move(p.x, p.y);
    await aba.mouse.up();
  }
  async function plantar(s, c) {
    await abaDeConstruir(s);
    const botao = `#menu-build [data-predio="${c.buildingId}"]`;
    if (!await aba.locator(botao).first().isVisible()) {
      const grupo = await ver((b) => document.querySelector(b)?.closest('[data-grupo]')?.dataset.grupo ?? null, botao);
      await apertar(`#menu-build .subaba[data-grupo="${String(grupo)}"]`);
    }
    await apertar(botao);
    await comFerramenta(c.buildingId, async () => {
      const [canto] = await enquadrar(lote({ tipo: c.buildingId, gx: c.gx, gy: c.gy }).filter((t, i) => i === 0 || t.gx === c.gx || t.gy === c.gy).sort((a, b) => Number(b.gx === c.gx && b.gy === c.gy) - Number(a.gx === c.gx && a.gy === c.gy)));
      await clicar(canto);
    });
  }
  async function tracarRua(s, tiles) {
    await largar(s);
    // rua comprida vai em trechos que cabem na tela, cada um comecando onde o outro parou
    for (let i = 0; i < tiles.length; i += 30) {
      await aba.keyboard.press('r');
      await comFerramenta('estrada', () => arrastar(tiles.slice(Math.max(0, i - 1), i + 30)));
    }
  }
  async function arar(s, { recurso, tiles }) {
    await abaDeConstruir(s);
    await apertar(`#menu-build [data-ferramenta="campo-${recurso}"]`);
    const linhas = [];
    for (const t of [...tiles].sort((a, b) => a.gy - b.gy || a.gx - b.gx)) {
      const ultima = linhas.at(-1); const fim = ultima?.at(-1);
      if (fim !== undefined && fim.gy === t.gy && fim.gx === t.gx - 1) ultima.push(t); else linhas.push([t]);
    }
    await comFerramenta('campo', async () => { for (const linha of linhas) await arrastar(linha); });
  }
  /** Quantos por fileira, nos botoes de mais e menos do painel da tropa. O bando guarda a escolha: so a primeira marcha aperta varias vezes. */
  async function emFileiras(quer) {
    const agora = () => ver(() => Number(/\d+/.exec(document.querySelector('#painel-grupo [data-grupo="colunas"]')?.textContent ?? '')?.[0] ?? NaN));
    for (let i = 0, antes = NaN; i < 14; i += 1) {
      const n = await agora();
      if (Number.isNaN(n) || n === quer || n === antes) return;
      antes = n;
      await apertar(`#painel-grupo [data-acao="${n < quer ? 'mais' : 'menos'}-colunas"]`);
      await quadro();
    }
  }
  /** O botao direito no chao, com o arrasto que escolhe a frente. */
  async function marchar(s, c) {
    await escolher(s, c.unidades);
    if (c.colunas !== undefined) await emFileiras(c.colunas);
    const passo = c.direcao === undefined ? null : PASSOS[c.direcao];
    const frente = passo === null ? [] : [{ gx: c.destino.gx + passo[0] * 2, gy: c.destino.gy + passo[1] * 2 }];
    const [de, ate] = await enquadrar([c.destino, ...frente]);
    await aba.mouse.move(de.x, de.y);
    await aba.mouse.down({ button: 'right' });
    if (ate !== undefined) await aba.mouse.move(ate.x, ate.y, { steps: 3 });
    await aba.mouse.up({ button: 'right' });
  }
  async function atacarUnidade(s, c) {
    const alvo = s.unidades.porId[c.alvo];
    if (alvo === undefined) throw new Error('mao: o alvo ja caiu');
    await escolher(s, c.unidades);
    const lugar = lugares(s, [alvo]);
    await enquadrar(lugar);
    const [p] = await corpos(lugar);
    await clicar(p, { botao: 'right' });
  }
  async function atacarPredio(s, c) {
    const alvo = s.predios.porId[c.predio];
    if (alvo === undefined) throw new Error('mao: o predio ja caiu');
    await escolher(s, c.unidades);
    await clicar(await celulaDoPredio(alvo, s), { botao: 'right' });
  }

  /** Um comando da estrategia, em gestos. Lanca quando o gesto nao pegou: quem chama anota e segue. */
  async function executar(s, c) {
    switch (c.type) {
      case 'PlaceBlueprint': return plantar(s, c);
      case 'PlaceRoad': return tracarRua(s, c.tiles);
      case 'PlowField': return arar(s, c);
      case 'EnqueueTraining': await abrirPredio(s, c.predio); return noPainel(`#painel-predio [data-treinar="${c.unidade}"]`);
      case 'TrainSoldier': await abrirPredio(s, c.predio); return noPainel(`#painel-predio button[data-tipo="${c.tipo}"]`);
      case 'SetProductionQuota': {
        await abrirPredio(s, c.predio);
        for (const [m, n] of Object.entries(c.cota)) await encomendar(m, n);
        return undefined;
      }
      case 'DemolishBuilding': await abrirPredio(s, c.predio); return noPainel(`#painel-predio [data-demolir="${c.predio}"]`);
      case 'FeedUnits': await escolher(s, c.unidades); return noPainel('#painel-grupo [data-acao="alimentar"]');
      case 'MoveUnits': return marchar(s, c);
      case 'AttackUnit': return atacarUnidade(s, c);
      case 'AttackBuilding': return atacarPredio(s, c);
      default: throw new Error(`mao: nao sei fazer ${c.type} com o mouse`);
    }
  }
  return { ver, quadro, pausar, pausado, enquadrar, centrar, zoom, escolher, largar, apertar, executar, naMao, soldados: doJogador };
}
