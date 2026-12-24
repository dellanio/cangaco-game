import sys; sys.path.insert(0,'..'); from ed import ed
ed('src/three/sertao/nucleo/camada.ts',[
 ("  readonly fileira: { readonly direcao: number; readonly lugares: readonly TileClicado[] } | null;","  readonly fileira: { readonly direcao: number; readonly lugares: readonly (TileClicado & { readonly id: string })[] } | null;\n  /** Quem o botao direito mandaria atacar ou converter agora: unidade ou predio inimigo sob o ponteiro. */\n  readonly mira: string | null;")])
ed('src/three/sertao/sinais/recibo.ts',[
 ("/** Duas ordens do mesmo gesto","/** Quem estes comandos atacam ou convertem: o que a mira mostra antes do clique e exatamente o que o clique mandaria. */\nexport function alvoDosComandos(comandos: readonly Command[]): string | null {\n  for (const c of comandos) {\n    if (c.type === 'AttackUnit' || c.type === 'ConvertUnit') return c.alvo;\n    if (c.type === 'AttackBuilding') return c.predio;\n  }\n  return null;\n}\n\n/** Duas ordens do mesmo gesto")])
ed('tests/sertao/apoio.ts',[("fileira: null, recibo: null, ...mao","fileira: null, recibo: null, mira: null, ...mao")])
ed('src/three/sertao/sinais/sinais.ts',[
 ("import { lerPrevia } from './previa';","import type { Golpe } from '../efeitos/golpes';\nimport { criarAlcance } from './alcance';\nimport type { CamadaDeAlcance } from './alcance';\nimport { lutaDoBando, rezas, SEM_LUTA, vidaPerdida } from './luta';\nimport type { LutaDoBando } from './luta';\nimport { lerPrevia } from './previa';"),
 ("const RECIBO_MS = 520;\n","const RECIBO_MS = 520;\n/** Passos em que o anel da vida fica em volta de quem apanhou, mesmo sem estar escolhido, e os do clarao da conversao. */\nconst MOSTRA_A_VIDA = 20;\nconst CLARAO = 9;\nconst raioDe = (c: Corpo): number => (c.familia === 'montado' ? 0.52 : 0.33);\n"),
 ("import type { CamadaDeGente } from '../gente/camada';","import type { CamadaDeGente } from '../gente/camada';\nimport type { Corpo } from '../gente/corpo';"),
 ("  readonly marcas: number;\n  sincronizar(estado: GameState, visao: VisaoLocal): void;","  readonly marcas: number;\n  /** A luta do bando na mao, como esta desenhada agora. */\n  readonly luta: LutaDoBando;\n  readonly alcance: CamadaDeAlcance;\n  sincronizar(estado: GameState, visao: VisaoLocal, golpes: readonly Golpe[]): void;"),
 ("  let chaveDaPrevia = '';\n  /** O anel","""  let chaveDaPrevia = '';
  const alcance = criarAlcance(cena, a);
  let luta: LutaDoBando = SEM_LUTA;
  /** A mao de quando `luta` e a mancha foram lidas: so se le de novo quando ela ou o estado mudam. */
  let tropaLida: readonly string[] = [];
  let fileiraLida = '';
  let emReza: ReturnType<typeof rezas> = [];
  const convertidos = new Map<string, number>();
  let relida = true;
  const mesmaTropa = (b: readonly string[]): boolean => b.length === tropaLida.length && b.every((id, i) => id === tropaLida[i]);
  function lerLuta(e: GameState, v: VisaoLocal, mao: Quadro['mao']): void {
    // cada quadro monta outra lista de lugares: compara-se o desenho, nao o objeto
    const f = mao.fileira === null ? '' : `${mao.fileira.direcao}|${mao.fileira.lugares.length}|${mao.fileira.lugares[0]?.gx ?? 0},${mao.fileira.lugares[0]?.gy ?? 0}|${mao.fileira.lugares.at(-1)?.gx ?? 0},${mao.fileira.lugares.at(-1)?.gy ?? 0}`;
    if (!relida && f === fileiraLida && mesmaTropa(mao.tropa)) return;
    relida = false; fileiraLida = f; tropaLida = mao.tropa;
    const antes = luta.atiradores;
    luta = lutaDoBando(e, mao.tropa, v);
    if (mao.fileira !== null) {
      const { direcao, lugares } = mao.fileira;
      const ids = new Set(luta.atiradores.map((u) => u.id));
      alcance.mostrar(lugares.flatMap((t) => (ids.has(t.id) ? [{ ...e.unidades.porId[t.id]!, gx: t.gx, gy: t.gy, direcao }] : [])));
      arrastando = true;
      return;
    }
    const parados = !arrastando && antes.length === luta.atiradores.length && antes.every((u, i) => { const n = luta.atiradores[i]!; return u.id === n.id && u.gx === n.gx && u.gy === n.gy && u.direcao === n.direcao; });
    arrastando = false;
    if (!parados) alcance.mostrar(luta.atiradores);
  }
  let arrastando = false;
  /** A mira em volta de uma unidade ou de uma casa. */
  function mirar(id: string, cor: readonly [number, number, number], forca: number, folga: number): void {
    const c = gente.vivos.get(id);
    if (c !== undefined) { const r = raioDe(c) + 0.13 + folga; perto.por(MARCA.mira, c.x0, c.z0, c.x1, c.z1, r, r, 0, ...cor, forca); return; }
    const l = predios.naTela.get(id)?.lote;
    if (l !== undefined) largas.por(MARCA.mira, (l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2, (l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2, (l.x1 - l.x0) / 2 + 0.08 + folga, (l.z1 - l.z0) / 2 + 0.08 + folga, 0, ...cor, forca);
  }
  function desenharLuta(e: GameState, mao: Quadro['mao'], agoraMs: number): void {
    for (const id of luta.alvos) mirar(id, COR.recusa, 1, 0);
    if (mao.mira !== null && !luta.alvos.includes(mao.mira)) mirar(mao.mira, COR.alerta, 1, 0.05 + 0.03 * Math.sin(agoraMs / 140));
    // a seta da ameaca vem do sul, sem anel, e bate no pe de quem luta com a tropa
    const bate = 0.06 * Math.abs(Math.sin(agoraMs / 190));
    for (const id of luta.ameacas) {
      const c = gente.vivos.get(id);
      if (c === undefined) continue;
      const s = raioDe(c) + 0.26 + bate;
      perto.por(MARCA.seta, c.x0, c.z0 + s, c.x1, c.z1 + s, 0.2, 0.2, Math.PI, ...COR.recusa, 1);
    }
    for (const c of gente.vivos.values()) {
      if (c.desdeAPancada >= MOSTRA_A_VIDA || mao.tropa.includes(c.id)) continue;
      const u = e.unidades.porId[c.id];
      const falta = u === undefined ? null : vidaPerdida(u);
      if (falta === null) continue;
      const cor = corDoBando(c.lado); const r = raioDe(c) * 0.9;
      perto.por(MARCA.anel, c.x0, c.z0, c.x1, c.z1, r, r, 0, cor.r, cor.g, cor.b, Math.min(1, (MOSTRA_A_VIDA - c.desdeAPancada) / 6) * 0.9, falta);
    }
    for (const r of emReza) {
      const c = gente.vivos.get(r.alvo);
      if (c !== undefined) perto.por(MARCA.reza, c.x0, c.z0, c.x1, c.z1, raioDe(c) + 0.2, raioDe(c) + 0.2, 0, ...COR.gelo, 1, r.fracao);
    }
    for (const [id, idade] of convertidos) {
      const c = gente.vivos.get(id);
      if (c === undefined) continue;
      const k = idade / CLARAO; const r = raioDe(c) + 0.2 + 0.7 * k;
      perto.por(MARCA.anel, c.x0, c.z0, c.x1, c.z1, r, r, 0, ...COR.gelo, 1 - k * k);
    }
  }
  /** O anel"""),
 ("    get marcas() { return perto.quantos + largas.quantos; },\n    sincronizar(agora, v) { estado = agora; visao = v; chaveDaPrevia = ''; },","""    get marcas() { return perto.quantos + largas.quantos; },
    get luta() { return luta; },
    alcance,
    sincronizar(agora, v, golpes) {
      estado = agora; visao = v; chaveDaPrevia = ''; relida = true;
      emReza = rezas(agora, v);
      for (const [id, idade] of convertidos) if (idade >= CLARAO) convertidos.delete(id); else convertidos.set(id, idade + 1);
      for (const g of golpes) if (g.tipo === 'conversao' && g.alvo !== null) convertidos.set(g.alvo, 0);
    },"""),
 ("      const { mao } = q;\n","      const { mao } = q;\n      lerLuta(estado, visao, mao);\n"),
 ("        const r = c.familia === 'montado' ? 0.52 : 0.33;\n        perto.por(MARCA.anel, c.x0, c.z0, c.x1, c.z1, r, r, 0, cor.r, cor.g, cor.b, 1);","        const r = raioDe(c);\n        const u = estado.unidades.porId[id];\n        perto.por(MARCA.anel, c.x0, c.z0, c.x1, c.z1, r, r, 0, cor.r, cor.g, cor.b, 1, u === undefined ? 0 : vidaPerdida(u) ?? 0);"),
 ("      if (mao.destino !== null) {","      desenharLuta(estado, mao, q.agoraMs);\n      if (mao.destino !== null) {"),
 ("      const raio = (c.familia === 'montado' ? 0.52 : 0.33) * (r.tipo","      const raio = raioDe(c) * (r.tipo"),
 ("      let alcance = null;\n","      let colheita = null;\n"),
 ("          alcance = previaDeAlcance(visao.conhecido.ler(estado), previa.predio, gx, gy);","          colheita = previaDeAlcance(visao.conhecido.ler(estado), previa.predio, gx, gy);"),
 ("          alcance = previaDeAlcance(visao.conhecido.ler(estado), p.tipo, x0, z0);","          colheita = previaDeAlcance(visao.conhecido.ler(estado), p.tipo, x0, z0);"),
 ("      if (alcance !== null) {\n        const { x0, y0, x1, y1 } = alcance.moldura;","      if (colheita !== null) {\n        const { x0, y0, x1, y1 } = colheita.moldura;"),
 ("    reiniciar() { estado = null; visao = null; previa = null; chaveDaPrevia = ''; },\n    descartar() { perto.descartar(); largas.descartar(); },","    reiniciar() { estado = null; visao = null; previa = null; chaveDaPrevia = ''; luta = SEM_LUTA; tropaLida = []; fileiraLida = ''; arrastando = false; emReza = []; convertidos.clear(); alcance.reiniciar(); perto.limpar(); largas.limpar(); perto.enviar(); largas.enviar(); },\n    descartar() { perto.descartar(); largas.descartar(); alcance.descartar(); },")])
