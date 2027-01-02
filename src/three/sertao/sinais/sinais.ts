// O que o jogador precisa enxergar da propria mao: quem esta escolhido, para onde vai, onde a obra cabe e por que nao cabe.
import type { IUniform, Scene } from 'three';
import { previaDeAlcance } from '../../../tela/alcance-de-colheita';
import { noEixoDaVista, projetar } from '../visao/camera';
import type { Vista } from '../visao/camera';
import { lugarDaInsignia } from './insignias';
import { encaixarVida } from './barras';
import type { Reserva } from './barras';
import { faixaDaVida } from '../../../tela/faixa-da-vida';
import { gameData } from '../../../sim/data';
import type { GameState } from '../../../sim/state';
import { corDoBando } from '../cores';
import type { CamadaDeGente } from '../gente/camada';
import type { Corpo } from '../gente/corpo';
import type { Ambiente } from '../materia/ambiente';
import { MARCA, Marcas } from '../materia/marcas';
import { RISCO_DO_CAVALO } from '../mundo/contato';
import type { Ameaca } from './luta';
import type { Quadro, Recibo } from '../nucleo/camada';
import type { CamadaDePredios } from '../predios/camada';
import type { VisaoLocal } from '../ponte/visao-local';
import type { Golpe } from '../efeitos/golpes';
import { criarAlcance } from './alcance';
import type { CamadaDeAlcance } from './alcance';
import { lutaDoBando, marcasDaAmeaca, rezas, SEM_DESVIO, SEM_LUTA, vidaPerdida } from './luta';
import type { DesviosDaMarcha, LutaDoBando } from './luta';
import { classeDaTropa, bandosDeLonge, CLASSES, DE_LONGE_PX, MEIO_SIMBOLO_PX } from './bandos';
import type { BandoDeLonge } from './bandos';
import { lerPrevia } from './previa';
import type { Previa } from './previa';

/** Cores dos sinais, em RGB linear: gelo da selecao, verde do que cabe, vermelho do que nao, ocre do alerta. */
// a cor vai na chamada como tres numeros: espalhar o vetor cria uma lista por marca a cada quadro
const COR = { gelo: [0.871, 0.973, 1.0], cabe: [0.184, 0.701, 0.323], recusa: [0.956, 0.162, 0.107], alerta: [1.0, 0.462, 0.069] } as const;
/** A ameaca e roxa: nenhum bando usa essa cor, e o vermelho e a do bando coral. */
export const COR_DA_AMEACA = [0.560, 0.070, 0.830] as const;
/** A tinta da casa vazada na mao, mais viva que a da moldura porque so cobre metade dos pontos. */
const PLANTA = { cabe: [0.30, 0.95, 0.50], recusa: [1.0, 0.18, 0.12], alerta: [1.0, 0.62, 0.16] } as const;
/** A vida que resta, por faixa. */
const VIDA = { boa: [0.20, 0.66, 0.10], meia: [1.0, 0.48, 0.03], pouca: [0.95, 0.045, 0.025] } as const;
/** Meia-largura e meio-fundo da barra da vida, em celulas: de longe ela nunca fica menor que onze pontos por tres. */
export const meiaDaVida = (pxPorCelula: number, montado: boolean): { readonly x: number; readonly z: number } => ({ x: Math.max(montado ? 0.32 : 0.23, 5.5 / pxPorCelula), z: Math.max(0.06, 2.1 / pxPorCelula) });
const DESTINO_MS = 1400;
const RECIBO_MS = 520;
/** Passos do clarao da conversao. */
const CLARAO = 9;
/** Logo ao sul do risco do bando fica o sinal da ameaca. */
export const peDoRisco = (c: Corpo): number => (c.familia === 'montado' ? RISCO_DO_CAVALO.z + 0.06 : 0.36);
/** Meia-medida da marca da ameaca, em celulas: de longe ela nunca fica menor que nove pontos de largura. */
export const meiaDaAmeaca = (pxPorCelula: number, classe: Ameaca['classe']): number => (classe === 'mao' ? Math.max(0.20, 6.7 / pxPorCelula) : Math.max(0.17, 5.4 / pxPorCelula));
/** Da beira do risco ao centro da marca, em celulas: colada em quem ameaca, e nao no peito de quem vem atras. */
export const COLA_DA_AMEACA = -0.04;
/** Do pe ate um fio acima do chapeu, medido no chao rumo ao norte. No pe, a barra cairia na cabeca de quem esta logo ao sul e pareceria a dele. */
export const acimaDoChapeu = (montado: boolean): number => (montado ? 1.32 : 0.92);

const raioDe = (c: Corpo): number => (c.familia === 'montado' ? 0.52 : 0.33);

export interface Sinais {
  readonly previa: Previa | null;
  /** Quantas marcas o ultimo quadro pos no chao: a prova de que o sinal foi desenhado, e nao so guardado. */
  readonly marcas: number;
  /** A luta do bando na mao, como esta desenhada agora. */
  readonly luta: LutaDoBando;
  readonly alcance: CamadaDeAlcance;
  sincronizar(estado: GameState, visao: VisaoLocal, golpes: readonly Golpe[]): void;
  desenhar(q: Quadro): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarSinais(cena: Scene, a: Ambiente, fracao: IUniform<number>, predios: CamadaDePredios, gente: CamadaDeGente, altura: (x: number, z: number) => number): Sinais {
  const perto = new Marcas(cena, a, fracao, 1600, 1, 4, false, true);
  const largas = new Marcas(cena, a, fracao, 24, 24, 3, false, true);
  // a vida passa por cima de corpo e fumaca: na linha de choque, quem esta logo ao sul a cobriria
  // O destino compartilha a camada superior para não sumir no capim.
  const vidas = new Marcas(cena, a, fracao, 1600, 1, 9, true, true);
  let estado: GameState | null = null;
  let visao: VisaoLocal | null = null;
  let previa: Previa | null = null;
  let chaveDaPrevia = '';
  const alcance = criarAlcance(cena, a);
  let luta: LutaDoBando = SEM_LUTA;
  let comMarca: LutaDoBando['sinais'] = [];
  /** A mao de quando `luta` e a mancha foram lidas: so se le de novo quando ela ou o estado mudam. */
  let tropaLida: readonly string[] = [];
  let desviosLidos: DesviosDaMarcha = SEM_DESVIO;
  let fileiraLida = '';
  let emReza: ReturnType<typeof rezas> = [];
  const lideres = new Set<string>();
  let bandos: readonly BandoDeLonge[] = [];
  /** Quanto o lado ja descobriu quando a mancha do alcance foi pintada: a linha dela para na beira do conhecido. */
  let geracaoPintada = -1;
  const convertidos = new Map<string, number>();
  let relida = true;
  const mesmaTropa = (b: readonly string[]): boolean => b.length === tropaLida.length && b.every((id, i) => id === tropaLida[i]);
  function lerLuta(e: GameState, v: VisaoLocal, mao: Quadro['mao']): void {
    // cada quadro monta outra lista de lugares: compara-se o desenho, nao o objeto
    const f = mao.fileira === null ? '' : `${mao.fileira.direcao}|${mao.fileira.lugares.length}|${mao.fileira.lugares[0]?.gx ?? 0},${mao.fileira.lugares[0]?.gy ?? 0}|${mao.fileira.lugares.at(-1)?.gx ?? 0},${mao.fileira.lugares.at(-1)?.gy ?? 0}`;
    if (!relida && f === fileiraLida && mao.desvios === desviosLidos && mesmaTropa(mao.tropa)) return;
    relida = false; fileiraLida = f; tropaLida = mao.tropa; desviosLidos = mao.desvios;
    const antes = luta.atiradores;
    luta = lutaDoBando(e, mao.tropa, v, mao.desvios);
    comMarca = marcasDaAmeaca(e, luta.sinais);
    if (mao.fileira !== null) {
      const { direcao, lugares } = mao.fileira;
      const ids = new Set(luta.atiradores.map((u) => u.id));
      alcance.mostrar(lugares.flatMap((t) => (ids.has(t.id) ? [{ ...e.unidades.porId[t.id]!, gx: t.gx, gy: t.gy, direcao }] : [])), v.conheco);
      arrastando = true;
      return;
    }
    const parados = !arrastando && geracaoPintada === v.geracao && antes.length === luta.atiradores.length && antes.every((u, i) => { const n = luta.atiradores[i]!; return u.id === n.id && u.gx === n.gx && u.gy === n.gy && u.direcao === n.direcao; });
    arrastando = false;
    geracaoPintada = v.geracao;
    if (!parados) alcance.mostrar(luta.atiradores, v.conheco);
  }
  let arrastando = false;
  /** A mira em volta de uma unidade ou de uma casa. */
  function mirar(id: string, cor: readonly [number, number, number], forca: number, folga: number): void {
    const c = gente.vivos.get(id);
    if (c !== undefined) { const r = raioDe(c) + 0.13 + folga; perto.por(MARCA.mira, c.x0, c.z0, c.x1, c.z1, r, r, 0, cor[0], cor[1], cor[2], forca); return; }
    const l = predios.naTela.get(id)?.lote;
    if (l !== undefined) largas.por(MARCA.mira, (l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2, (l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2, (l.x1 - l.x0) / 2 + 0.08 + folga, (l.z1 - l.z0) / 2 + 0.08 + folga, 0, cor[0], cor[1], cor[2], forca);
  }
  function desenharLuta(e: GameState, mao: Quadro['mao'], agoraMs: number, vista: Vista): void {
    const { pxPorCelula } = vista;
    for (const id of luta.alvos) mirar(id, COR.recusa, 1, 0);
    if (mao.mira !== null && !luta.alvos.includes(mao.mira)) mirar(mao.mira, COR.alerta, 1, 0.05 + 0.03 * Math.sin(agoraMs / 140));
    // a marca entra no lote antes das barras: passa por cima de corpo e fumaca, e a vida por cima dela
    // o sinal da ameaca fica ao sul de quem a faz, sem anel: seta na arma de mao, alvo no atirador, divisa dupla no cavaleiro
    const bate = 0.04 * Math.abs(Math.sin(agoraMs / 190));
    for (const { id, classe } of comMarca) {
      const c = gente.vivos.get(id);
      if (c === undefined) continue;
      const m = meiaDaAmeaca(pxPorCelula, classe); const s = peDoRisco(c) + COLA_DA_AMEACA + bate;
      vidas.por(classe === 'mao' ? MARCA.ferro : classe === 'tiro' ? MARCA.atirador : MARCA.cavalo, c.x0, c.z0 + s, c.x1, c.z1 + s, m, m, classe === 'mao' ? Math.PI : 0, COR_DA_AMEACA[0], COR_DA_AMEACA[1], COR_DA_AMEACA[2], 1);
    }
    // Medir na mesma fração de movimento que o desenho. O relevo entra
    // pela altura do pé, sem dobrar a barra nas encostas.
    const rad = vista.inclinacao * Math.PI / 180;
    const escala = pxPorCelula * Math.sin(rad);
    // Na câmera baixa, a copa do chapéu sobe em relação ao plano da barra.
    const folga = Math.max(0, 1.16 / Math.tan(rad) - 0.92);
    const fila: { c: Corpo; falta: number; nivel: number; b: Reserva }[] = [];
    const abas: (Reserva & { lado: number })[] = [], ocupadas: Reserva[] = [];
    const corpos: Reserva[] = [];
    const selecionados = new Set(mao.tropa);
    // Sem seleção só as insígnias distantes precisam da projeção dos corpos.
    const medir = selecionados.size > 0 || (pxPorCelula < DE_LONGE_PX && bandos.length > 0);
    for (const c of medir ? gente.vivos.values() : []) {
      const x = c.x0 + c.dx0 + fracao.value * (c.x1 + c.dx1 - c.x0 - c.dx0), z = c.z0 + c.dz0 + fracao.value * (c.z1 + c.dz1 - c.z0 - c.dz0);
      const montado = c.familia === 'montado';
      const nivel = altura(x, z);
      const p = projetar(vista, x, nivel, z);
      const m = meiaDaVida(pxPorCelula, montado);
      const b = { x: p.x, y: p.y - escala * (acimaDoChapeu(montado) + folga), rx: Math.min(m.x * pxPorCelula, montado ? 15 : 11), ry: Math.min(m.z * escala, 2.2) };
      // Só os corpos visíveis participam. Fora do quadro, a marca
      // continua na sua âncora em vez de se prender à borda da tela.
      if (p.x + b.rx >= 0 && p.x - b.rx <= vista.largura && b.y >= -escala * 1.4 && b.y <= vista.altura) {
        if (selecionados.size) {
          const topo = b.y + escala * 0.12;
          const base = p.y - escala * 0.06;
          corpos.push({ x: p.x, y: (topo + base) / 2, rx: pxPorCelula * 0.265, ry: (base - topo) / 2 });
        }
        abas.push({ lado: c.lado, x: p.x, y: b.y + escala * 0.31, rx: pxPorCelula * 0.15, ry: escala * 0.12 });
      }
      if (!selecionados.has(c.id)) continue;
      const u = e.unidades.porId[c.id];
      const falta = u === undefined ? null : vidaPerdida(u);
      if (falta === null) continue;
      fila.push({ c, falta, nivel, b });
    }
    for (const { c, falta, nivel, b } of fila) {
      const s = -acimaDoChapeu(c.familia === 'montado') - folga;
      let desvio = 0, lateral = 0;
      if (b.x + b.rx >= 0 && b.x - b.rx <= vista.largura && b.y >= s * escala && b.y <= vista.altura) {
        const { x, y } = encaixarVida(b, ocupadas, corpos, vista.largura, vista.altura);
        lateral = (x - b.x) / pxPorCelula;
        b.x = x;
        desvio = (y - b.y) / escala;
        b.y = y;
        ocupadas.push(b);
      }
      const cor = VIDA[faixaDaVida(1 - falta)];
      const acima = noEixoDaVista(vista, 0, s);
      vidas.por(MARCA.vida, c.x0 + c.dx0 + acima.x, c.z0 + c.dz0 + acima.z, c.x1 + c.dx1 + acima.x, c.z1 + c.dz1 + acima.z, b.rx / pxPorCelula, b.ry / escala, nivel, cor[0], cor[1], cor[2], 1, 1 - falta, desvio, lateral);
    }
    desenharBandos(vista, ocupadas, abas);
    for (const r of emReza) {
      const c = gente.vivos.get(r.alvo);
      if (c !== undefined) perto.por(MARCA.reza, c.x0, c.z0, c.x1, c.z1, raioDe(c) + 0.2, raioDe(c) + 0.2, 0, COR.gelo[0], COR.gelo[1], COR.gelo[2], 1, r.fracao);
    }
    for (const [id, idade] of convertidos) {
      const c = gente.vivos.get(id);
      if (c === undefined) continue;
      const k = idade / CLARAO; const r = raioDe(c) + 0.2 + 0.7 * k;
      perto.por(MARCA.anel, c.x0 + c.dx0, c.z0 + c.dz0, c.x1 + c.dx1, c.z1 + c.dz1, r, r, 0, COR.gelo[0], COR.gelo[1], COR.gelo[2], 1 - k * k);
    }
  }
  /** De longe, um simbolo por bando, no meio de quem esta a vista e do mesmo tamanho na tela em qualquer zoom. */
  function desenharBandos(vista: Vista, barras: readonly Reserva[], abas: Reserva[]): void {
    const { pxPorCelula } = vista;
    const discos: Reserva[] = [];
    if (pxPorCelula >= DE_LONGE_PX) return;
    const seno = Math.sin(vista.inclinacao * Math.PI / 180);
    const m = MEIO_SIMBOLO_PX / pxPorCelula;
    // A reserva das abas cresce até cobrir o tronco e o raio das armas.
    for (const aba of abas) {
      aba.rx += 0.19 * pxPorCelula;
      aba.ry += 0.28 * pxPorCelula;
    }
    for (const b of bandos) {
      let n = 0; let x0 = 0; let z0 = 0; let x1 = 0; let z1 = 0;
      for (const id of b.membros) { const c = gente.vivos.get(id); if (c === undefined) continue; n += 1; x0 += c.x0; z0 += c.z0; x1 += c.x1; z1 += c.z1; }
      if (n === 0) continue;
      const cor = corDoBando(b.lado);
      const x = (x0 + (x1 - x0) * fracao.value) / n;
      const z = (z0 + (z1 - z0) * fracao.value) / n;
      const p = projetar(vista, x, altura(x, z), z);
      const { dx, dy } = lugarDaInsignia(p.x, p.y, vista.largura, vista.altura, barras, abas, discos, b.lado);
      discos.push({ x: p.x + dx, y: p.y + dy, rx: MEIO_SIMBOLO_PX, ry: MEIO_SIMBOLO_PX });
      vidas.por(MARCA.classe, x0 / n, z0 / n, x1 / n, z1 / n, m, m / seno, dy / (seno * pxPorCelula),
        cor.r, cor.g, cor.b, 1, CLASSES.indexOf(b.classe), dx / pxPorCelula);
    }
  }
  /** O anel de quem recebeu a ordem fecha sobre ele; o alvo ganha a mira. A forma muda com a ordem, nao so a cor. */
  function desenharRecibo(r: Recibo, t: number): void {
    // o relogio do quadro pode estar um fio atras do clique: o sinal nasce assim mesmo
    if (t >= 1) return;
    const k = Math.max(0, t);
    const forca = (1 - k * k) * (r.tipo === 'marchar' && r.tropa.length > 1 ? 0.12 : 1);
    const ataque = r.tipo === 'atacar' || r.tipo === 'converter' || r.tipo === 'investir';
    const cor: readonly [number, number, number] = ataque ? COR.alerta : COR.gelo;
    for (const id of r.tropa) {
      const c = gente.vivos.get(id);
      if (c === undefined) continue;
      const raio = raioDe(c) * (r.tipo === 'dividir' ? 1 + 0.7 * k : r.tipo === 'marchar' && r.tropa.length > 1 ? 1.08 - 0.27 * k : 1.7 - 0.7 * k);
      if (r.tipo === 'parar') perto.por(MARCA.lote, c.x0, c.z0, c.x1, c.z1, raio, raio, 0, cor[0], cor[1], cor[2], forca);
      else perto.por(MARCA.anel, c.x0 + c.dx0, c.z0 + c.dz0, c.x1 + c.dx1, c.z1 + c.dz1, raio, raio, 0, cor[0], cor[1], cor[2], forca);
    }
    if (r.lote !== null) {
      // a planta bate no chao: o contorno do lote chega de fora e assenta
      const folga = 0.35 * (1 - k);
      const [x, z] = [r.lote.gx + r.lote.largo / 2, r.lote.gy + r.lote.fundo / 2];
      const tinta: readonly [number, number, number] = r.lote.cabe ? COR.cabe : COR.recusa;
      largas.por(MARCA.lote, x, z, x, z, r.lote.largo / 2 + folga, r.lote.fundo / 2 + folga, 0, tinta[0], tinta[1], tinta[2], forca);
    }
    if (r.alvo === null) return;
    const alvo = gente.vivos.get(r.alvo);
    const casa = alvo === undefined ? predios.naTela.get(r.alvo) : undefined;
    if (alvo !== undefined) {
      const raio = 0.62 - 0.2 * k;
      perto.por(MARCA.recusa, alvo.x0, alvo.z0, alvo.x1, alvo.z1, raio, raio, Math.PI / 4, COR.recusa[0], COR.recusa[1], COR.recusa[2], forca);
    } else if (casa !== undefined) {
      const { x0, z0, x1, z1 } = casa.lote;
      largas.por(MARCA.recusa, (x0 + x1) / 2, (z0 + z1) / 2, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + 0.2 * (1 - k), (z1 - z0) / 2 + 0.2 * (1 - k), 0, COR.recusa[0], COR.recusa[1], COR.recusa[2], forca);
    }
  }
  return {
    get previa() { return previa; },
    get marcas() { return perto.quantos + largas.quantos + vidas.quantos; },
    get luta() { return luta; },
    alcance,
    sincronizar(agora, v, golpes) {
      estado = agora; visao = v; chaveDaPrevia = ''; relida = true;
      emReza = rezas(agora, v);
      lideres.clear();
      for (const g of agora.grupos?.lista ?? []) {
        const primeiro = g.membros[0];
        if (primeiro && g.membros.length > 1 && v.unidade(primeiro)) lideres.add(primeiro);
      }
      bandos = bandosDeLonge(agora, (id) => v.unidade(id));
      for (const [id, idade] of convertidos) if (idade >= CLARAO) convertidos.delete(id); else convertidos.set(id, idade + 1);
      for (const g of golpes) if (g.tipo === 'conversao' && g.alvo !== null) convertidos.set(g.alvo, 0);
    },
    desenhar(q) {
      perto.limpar(); largas.limpar(); vidas.limpar();
      if (estado === null || visao === null) return;
      const { mao } = q;
      lerLuta(estado, visao, mao);
      for (const id of mao.tropa) {
        const c = gente.vivos.get(id);
        if (c === undefined) continue;
        const cor = corDoBando(c.lado);
        const classe = classeDaTropa(c.tipo);
        const forma = mao.tropa.length === 1 || classe === null ? 0 : CLASSES.indexOf(classe) + 1;
        const lider = mao.tropa.length > 1 && lideres.has(id);
        const r = raioDe(c) * (mao.tropa.length > 1 && !lider ? 0.73 : 1);
        perto.por(MARCA.anel, c.x0 + c.dx0, c.z0 + c.dz0, c.x1 + c.dx1, c.z1 + c.dz1, r, r, 0, cor.r, cor.g, cor.b, mao.tropa.length > 1 ? 0.78 : 1, forma, lider ? 2 : mao.tropa.length > 1 ? 1 : 0);
        // para onde ela olha: a frente decide o combate
        const s = r + 0.13;
        const dx = Math.sin(c.g1) * s; const dz = Math.cos(c.g1) * s;
        perto.por(MARCA.seta, c.x0 + c.dx0 + dx, c.z0 + c.dz0 + dz, c.x1 + c.dx1 + dx, c.z1 + c.dz1 + dz, 0.11, 0.11, c.g1, COR.gelo[0], COR.gelo[1], COR.gelo[2], 0.95);
      }
      desenharLuta(estado, mao, q.agoraMs, q.vista);
      // o clique pisca; o destino fica ate a tropa chegar. De longe a marca cresce para nao sumir no capim
      const r = Math.max(0.4, 9 / q.vista.pxPorCelula);
      for (const d of luta.destinos) {
        const [x, z, giro] = [d.gx + 0.5, d.gy + 0.5, Math.PI - d.direcao * (Math.PI / 4)];
        const [dx, dz] = [Math.sin(giro) * r * 1.55, Math.cos(giro) * r * 1.55];
        // Duas pontas indicam o rumo, sem traçar um caminho fictício
        // nem consultar obstáculos escondidos no mapa.
        if (luta.destinos.length === 1 && mao.tropa.length > 1) {
          // O claro pulsa no ponto de chegada sem consultar o terreno oculto.
          const pulso = 0.5 + 0.5 * Math.sin(q.agoraMs * 0.005);
          perto.por(MARCA.mancha, x, z, x, z, r, r, 0, 1, 0.62, 0.12, 0.14 + 0.18 * pulso, r * (1.8 + pulso));
          let sx = 0, sz = 0, n = 0;
          for (const id of mao.tropa) {
            const c = gente.vivos.get(id);
            if (!c) continue;
            sx += c.x0 + c.dx0 + fracao.value * (c.x1 + c.dx1 - c.x0 - c.dx0);
            sz += c.z0 + c.dz0 + fracao.value * (c.z1 + c.dz1 - c.z0 - c.dz0);
            n++;
          }
          if (n > 0) {
            const ux = x - sx / n, uz = z - sz / n;
            const dist = Math.hypot(ux, uz);
            if (dist > 6 * r) for (let i = 0; i < 2; i++) {
              const recuo = (2.05 + i * 1.14) * r / dist;
              const px = x - ux * recuo, pz = z - uz * recuo;
              perto.por(MARCA.seta, px, pz, px, pz, r * 0.53, r * 0.53, Math.atan2(ux, uz), 1, 0.65, 0.15, 0.94 - i * 0.26);
            }
          }
        }
        vidas.por(MARCA.destino, x, z, x, z, r, r, 0, COR.gelo[0], COR.gelo[1], COR.gelo[2], 1, 0);
        perto.por(MARCA.seta, x + dx, z + dz, x + dx, z + dz, r * 0.6, r * 0.6, giro, COR.gelo[0], COR.gelo[1], COR.gelo[2], 1);
      }
      if (mao.destino !== null) {
        const t = (q.agoraMs - mao.destino.desdeMs) / DESTINO_MS;
        if (t >= 0 && t < 1) { const x = mao.destino.gx + 0.5; const z = mao.destino.gy + 0.5; vidas.por(MARCA.destino, x, z, x, z, 0.46, 0.46, 0, COR.gelo[0], COR.gelo[1], COR.gelo[2], 1, t); }
      }
      if (mao.fileira !== null) {
        // um pe de cada homem no chao, e a seta da frente so na primeira fileira
        const giro = Math.PI - mao.fileira.direcao * (Math.PI / 4);
        const [fx, fz] = [Math.sin(giro), Math.cos(giro)];
        const naFrente = Math.max(...mao.fileira.lugares.map((t) => t.gx * fx + t.gy * fz));
        for (const t of mao.fileira.lugares) {
          const x = t.gx + 0.5; const z = t.gy + 0.5;
          perto.por(MARCA.anel, x, z, x, z, 0.27, 0.27, 0, COR.gelo[0], COR.gelo[1], COR.gelo[2], 0.8);
          if (t.gx * fx + t.gy * fz > naFrente - 0.6) perto.por(MARCA.seta, x + fx * 0.44, z + fz * 0.44, x + fx * 0.44, z + fz * 0.44, 0.17, 0.17, giro, COR.gelo[0], COR.gelo[1], COR.gelo[2], 0.95);
        }
      }
      if (mao.recibo !== null) desenharRecibo(mao.recibo, (q.agoraMs - mao.recibo.desdeMs) / RECIBO_MS);
      // a regra so e consultada quando a mao ou o estado mudam, nunca a cada quadro
      const f = mao.ferramenta;
      const chave = `${f.modo}|${f.predioAtivo ?? ''}|${f.culturaAtiva ?? ''}|${mao.celula === null ? '' : `${mao.celula.gx},${mao.celula.gy}`}|${mao.trecho?.length ?? 0}`;
      if (chave !== chaveDaPrevia) { chaveDaPrevia = chave; previa = lerPrevia(estado, visao, mao); }
      let colheita = null;
      predios.fantasma = null;
      if (previa !== null) {
        const cor: readonly [number, number, number] = previa.tipo === 'apagar' || previa.incerto ? COR.alerta : previa.cabe ? COR.cabe : COR.recusa;
        const tipo = previa.cabe ? MARCA.celula : MARCA.recusa;
        if (previa.predio !== null) {
          const [l, h] = gameData.predios.find((p) => p.id === previa!.predio)?.tamanho ?? [1, 1];
          const { gx, gy } = previa.celulas[0]!;
          const x = gx + l! / 2; const z = gy + h! / 2;
          largas.por(previa.cabe ? MARCA.lote : MARCA.recusa, x, z, x, z, l! / 2, h! / 2, 0, cor[0], cor[1], cor[2], 1);
          // a faixa sul e a porta: e por ela que a carga entra
          perto.por(MARCA.seta, x, gy + h! + 0.42, x, gy + h! + 0.42, 0.26, 0.26, Math.PI, cor[0], cor[1], cor[2], 0.95);
          predios.fantasma = { tipo: previa.predio, x, z, cor: previa.incerto ? PLANTA.alerta : previa.cabe ? PLANTA.cabe : PLANTA.recusa };
          colheita = previaDeAlcance(visao.conhecido.ler(estado), previa.predio, gx, gy);
        } else for (const c of previa.celulas) perto.por(tipo, c.gx + 0.5, c.gy + 0.5, c.gx + 0.5, c.gy + 0.5, 0.47, 0.47, 0, cor[0], cor[1], cor[2], 0.95);
      } else if (mao.predioAberto !== null) {
        const p = predios.naTela.get(mao.predioAberto);
        if (p !== undefined) {
          const { x0, z0, x1, z1 } = p.lote;
          largas.por(MARCA.lote, (x0 + x1) / 2, (z0 + z1) / 2, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + 0.04, (z1 - z0) / 2 + 0.04, 0, COR.gelo[0], COR.gelo[1], COR.gelo[2], 0.95);
          colheita = previaDeAlcance(visao.conhecido.ler(estado), p.tipo, x0, z0);
        }
      }
      if (colheita !== null) {
        const { x0, y0, x1, y1 } = colheita.moldura;
        largas.por(MARCA.lote, (x0 + x1) / 2, (y0 + y1) / 2, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 0, COR.alerta[0], COR.alerta[1], COR.alerta[2], 0.45);
      }
      perto.enviar(); largas.enviar(); vidas.enviar();
    },
    reiniciar() { estado = null; visao = null; previa = null; chaveDaPrevia = ''; luta = SEM_LUTA; tropaLida = []; fileiraLida = ''; arrastando = false; emReza = []; bandos = []; geracaoPintada = -1; convertidos.clear(); alcance.reiniciar(); perto.limpar(); largas.limpar(); vidas.limpar(); perto.enviar(); largas.enviar(); vidas.enviar(); },
    descartar() { perto.descartar(); largas.descartar(); vidas.descartar(); alcance.descartar(); },
  };
}
