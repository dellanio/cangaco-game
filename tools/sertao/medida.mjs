// O que se le da pagina para medir: a memoria da placa, os recursos vivos e o tempo da GPU quando o navegador conta. So leitura.

/** Uma vez por aba: o tempo de cada passo da simulacao, o do desenho por quadro e, se der, o da GPU. */
export const instrumentar = (aba) => aba.evaluate(() => {
  if (window.__medida !== undefined) return window.__medida.gpu;
  const j = window.__sertao; const m = { passos: [], quadros: [], gpuMs: [], gpu: 'indisponivel', soma: 0, chave: null };
  window.__medida = m;
  const { laco, palco } = j;
  // passo e desenho saem de dois pedidos de quadro: a hora da linha do tempo diz quais cairam no mesmo
  const somar = (ms) => {
    const q = document.timeline.currentTime;
    if (q !== m.chave) { if (m.chave !== null) m.quadros.push(m.soma); m.chave = q; m.soma = 0; }
    m.soma += ms;
  };
  const tique = laco.tique.bind(laco);
  laco.tique = (agora) => {
    const t = performance.now(); const n = tique(agora); const gasto = performance.now() - t;
    if (n > 0) for (let i = 0; i < n; i += 1) m.passos.push(gasto / n);
    somar(gasto);
    return n;
  };
  const { desenhista } = palco; const gl = desenhista.getContext();
  const relogio = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (relogio !== null) m.gpu = 'EXT_disjoint_timer_query_webgl2';
  const espera = [];
  const render = desenhista.render.bind(desenhista);
  desenhista.render = (cena, camera) => {
    m.cena = cena;
    const pergunta = relogio !== null && espera.length < 8 ? gl.createQuery() : null;
    if (pergunta !== null) gl.beginQuery(relogio.TIME_ELAPSED_EXT, pergunta);
    render(cena, camera);
    if (pergunta !== null) { gl.endQuery(relogio.TIME_ELAPSED_EXT); espera.push(pergunta); }
    while (espera.length > 0 && gl.getQueryParameter(espera[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q = espera.shift();
      // a placa interrompida no meio nao conta tempo que preste
      if (!gl.getParameter(relogio.GPU_DISJOINT_EXT)) m.gpuMs.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(q);
    }
  };
  const cpu = palco.medidas.cpuMs; const empurrar = cpu.push.bind(cpu);
  cpu.push = (desenho) => { somar(desenho); return empurrar(desenho); };
  return m.gpu;
});

/** A memoria de textura, uma a uma: largura x altura x camadas x bytes do formato, mais um terco quando ha mipmaps. Estimativa pelo
 *  formato pedido; o que o driver guarda por dentro nao se le do navegador. */
export const memoriaDeTextura = (aba) => aba.evaluate(() => {
  const { cena } = window.__medida; const { desenhista } = window.__sertao.palco;
  const vistas = new Map();
  const CANAIS = { 1023: 4, 1022: 3, 1028: 1, 1030: 2, 1024: 1, 1026: 1 };
  const BYTES = { 1009: 1, 1010: 1, 1011: 2, 1012: 2, 1014: 4, 1015: 4, 1016: 2 };
  const juntar = (t, nome) => {
    if (t === null || t === undefined || t.isTexture !== true || vistas.has(t.uuid)) return;
    const i = t.image ?? {}; const [w, h, d] = [i.width ?? 0, i.height ?? 0, i.depth ?? 1];
    const temMips = t.generateMipmaps === true || (t.mipmaps?.length ?? 0) > 1;
    const bytes = w * h * d * (CANAIS[t.format] ?? 4) * (BYTES[t.type] ?? 1) * (temMips ? 4 / 3 : 1);
    vistas.set(t.uuid, { nome: t.name || nome, w, h, camadas: d, formato: t.format, tipo: t.type, mipmaps: temMips, naPlaca: desenhista.properties.get(t).__webglTexture !== undefined, MiB: Number((bytes / 1048576).toFixed(3)) });
  };
  juntar(cena.environment, 'ceu'); juntar(cena.background, 'fundo');
  cena.traverse((o) => {
    for (const m of [o.material, o.customDepthMaterial].flat()) {
      if (m === undefined || m === null) continue;
      for (const [k, v] of Object.entries(m)) juntar(v, k);
      // as nossas texturas entram no shader ja montado (`onBeforeCompile`), e nao aparecem no material: quem as conhece e o desenhista
      for (const [k, u] of Object.entries(desenhista.properties.get(m).uniforms ?? m.uniforms ?? {})) for (const v of [u?.value].flat()) juntar(v, k);
    }
    if (o.isLight && o.shadow?.map) { juntar(o.shadow.map.texture, 'sombra'); juntar(o.shadow.map.depthTexture, 'sombra-profundidade'); }
  });
  const c = desenhista.domElement;
  // a tela: cor e profundidade, com as quatro amostras da suavizacao quando ligada
  const amostras = desenhista.getContext().getContextAttributes().antialias ? 4 : 1;
  const tela = Number(((c.width * c.height * 8 * amostras) / 1048576).toFixed(1));
  const texturas = [...vistas.values()].sort((a, b) => b.MiB - a.MiB);
  return { MiB: Number(texturas.reduce((s, t) => s + t.MiB, 0).toFixed(1)), naPlaca: desenhista.info.memory.textures, contadas: texturas.filter((x) => x.naPlaca).length, telaMiB: tela, texturas };
});

/** O que nao pode crescer com o uso. O heap sai depois de duas coletas pedidas ao navegador. */
export async function recursosVivos(aba) {
  const cdp = await aba.context().newCDPSession(aba);
  await cdp.send('HeapProfiler.enable');
  for (let i = 0; i < 2; i += 1) { await cdp.send('HeapProfiler.collectGarbage'); await aba.waitForTimeout(300); }
  const { usedSize } = await cdp.send('Runtime.getHeapUsage');
  const contas = await cdp.send('Memory.getDOMCounters');
  await cdp.detach();
  const doJogo = await aba.evaluate(() => {
    const { palco, estado } = window.__sertao; const { memory, programs } = palco.desenhista.info;
    return { tick: estado().tick, geometrias: memory.geometries, texturas: memory.textures, programas: programs.length, som: window.__cangacoSom?.contadores() ?? null };
  });
  return { ...doJogo, heapMiB: Number((usedSize / 1048576).toFixed(2)), nosDoDom: contas.nodes, ouvintes: contas.jsEventListeners };
}

export const quantis = (lista) => {
  const o = [...lista].sort((a, b) => a - b); const q = (p) => Number((o[Math.min(o.length - 1, Math.floor(p * o.length))] ?? 0).toFixed(2));
  return { p50: q(0.5), p95: q(0.95), p99: q(0.99), pior: Number((o.at(-1) ?? 0).toFixed(2)), amostras: o.length };
};
export const mediana = (lista) => { const o = [...lista].sort((a, b) => a - b); return o.length === 0 ? null : o[Math.floor(o.length / 2)]; };
