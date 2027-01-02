// A gente toda: le o estado uma vez por passo, guarda de onde a onde cada corpo vai, e a placa anima o meio do caminho.
import { preencherPostos } from './postos';
import type { IUniform, Scene } from 'three';
import { unidadesInvisiveis } from '../../../tela/visibilidade';
import { gameData } from '../../../sim/data';
import type { GameState } from '../../../sim/state';
import type { Acervo } from '../acervo';
import { corDoBando } from '../cores';
import type { Ambiente } from '../materia/ambiente';
import type { Quadro } from '../nucleo/camada';
import { DEGRAUS, ehMultidao, nivelDeDetalhe } from '../nucleo/detalhe';
import type { VisaoLocal } from '../ponte/visao-local';
import type { Golpe } from '../efeitos/golpes';
import { andar, cair, nascer, virarParaCair } from './corpo';
import type { Corpo } from './corpo';
import { gestoDaUnidade } from './gesto';
import { FamiliaDeGente } from './familia-de-gente';
import { retanguloVisto } from '../visao/camera';

/** O osso das costas, onde a carga vai presa. */
const CARGA = 17;
/** Folga da vista, em celulas, e o degrau em que ela anda: a tropa e reenchida quando a camera cruza um degrau. */
const FOLGA = 3;
const DEGRAU = 4;
export const MILITARES: ReadonlySet<string> = new Set([...gameData.unidades.militares.tipos, ...gameData.unidades.mercenarios.tipos].map((t) => t.id));
const HZ = gameData.tempo.tickHz;

export interface CamadaDeGente {
  /** Os corpos vivos a vista, por id: seleção, vida e sons leem daqui onde cada um esta desenhado. */
  readonly vivos: ReadonlyMap<string, Corpo>;
  readonly postos: readonly Corpo[];
  readonly mortos: readonly { readonly corpo: Corpo; idade: number }[];
  readonly semModelo: ReadonlySet<string>;
  /** O nivel de detalhe em que a gente esta desenhada agora: 0 e o mais perto. So para diagnostico. */
  readonly nivel: number;
  /** Quantas fatias cada lote mandou por ultimo: corpos e cargas. So para diagnostico. */
  readonly fatias: readonly FamiliaDeGente['fatias'][];
  /** `golpes`: o que a luta fez neste passo, ja lido por quem monta a cena. */
  sincronizar(antes: GameState | null, estado: GameState, visao: VisaoLocal, golpes: readonly Golpe[]): void;
  desenhar(q: Quadro): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarCamadaDeGente(cena: Scene, a: Ambiente, acervo: Acervo, fracao: IUniform<number>): CamadaDeGente {
  const corpos = new FamiliaDeGente(cena, a, fracao, acervo.gente, acervo.poses.pe);
  const cargas = new FamiliaDeGente(cena, a, fracao, acervo.mercadorias, acervo.poses.pe, { osso: CARGA, escala: 1 });
  const vivos = new Map<string, Corpo>();
  const postos: Corpo[] = [];
  const mortos: { corpo: Corpo; idade: number }[] = [];
  const semModelo = new Set<string>();
  const apanharam = new Map<string, Golpe>();
  const escaparam = new Set<string>();
  /** Quem morreu neste passo, e o golpe que o derrubou (`null`: a fome). */
  const morreram = new Map<string, Golpe | null>();
  let nivel = 0;
  let multidao = false;
  let sujo = true;

  /** O que a vista cobre, em degraus: fora disso ninguem vai para a placa. */
  let [x0, z0, x1, z1] = [0, 0, 0, 0];
  const aVista = (c: Corpo): boolean => c.x1 >= x0 && c.x1 <= x1 && c.z1 >= z0 && c.z1 <= z1;
  const clipesDe = (c: Corpo): Acervo['poses']['pe']['clipes'] => acervo.poses[c.familia].clipes;

  return {
    vivos, postos, mortos, semModelo,
    sincronizar(antes, estado, visao, golpes) {
      apanharam.clear(); escaparam.clear(); morreram.clear();
      if (antes !== null) for (const e of estado.events) {
        if (e.type === 'unit-killed' || e.type === 'unit-starved') morreram.set(e.unidade, null);
      }
      for (const g of golpes) {
        if (g.alvo === null) continue;
        if (g.tipo === 'acerto') { apanharam.set(g.alvo, g); if (g.matou) morreram.set(g.alvo, g); } else if (g.tipo === 'erro') escaparam.add(g.alvo);
      }
      let fica = 0;
      for (const m of mortos) { m.idade += 1; if (cair(m.corpo, clipesDe(m.corpo), HZ, m.idade)) mortos[fica++] = m; }
      mortos.length = fica;
      for (const [id, c] of vivos) {
        if (estado.unidades.porId[id] !== undefined) continue;
        vivos.delete(id);
        // so cai a vista de quem esta vendo o lugar
        const golpe = morreram.get(id);
        if (golpe !== undefined && visao.vejo(c.x1, c.z1)) { cair(c, clipesDe(c), HZ, 0); if (golpe !== null) virarParaCair(c, golpe.dx, golpe.dz); mortos.push({ corpo: c, idade: 0 }); }
      }
      const novos = new Set<string>();
      const dentro = unidadesInvisiveis(estado);
      preencherPostos(postos, estado, visao, dentro, acervo);
      for (const id of estado.unidades.ordem) {
        const u = estado.unidades.porId[id];
        if (u === undefined) continue;
        if (dentro.has(id) || !visao.unidade(id)) { vivos.delete(id); continue; }
        const g = gestoDaUnidade(estado, u, MILITARES.has(u.tipo), (quem) => visao.unidade(quem));
        let c = vivos.get(id);
        const nasceu = !c || c.tipo !== u.tipo || c.lado !== u.lado;
        if (c === undefined || c.tipo !== u.tipo || c.lado !== u.lado) {
          const m = acervo.gente.get(u.tipo);
          if (m === undefined) { semModelo.add(u.tipo); continue; }
          const familia = m.familia === 'montado' ? 'montado' : 'pe';
          c = nascer(id, u.tipo, u.lado, familia, familia === 'montado' ? 'monta' : m.jeito ?? 'civil', g, acervo.poses[familia].clipes);
          const cor = corDoBando(u.lado);
          c.r = cor.r; c.g = cor.g; c.b = cor.b;
          vivos.set(id, c);
        }
        andar(c, g, clipesDe(c), HZ, apanharam.has(id), escaparam.has(id), apanharam.get(id) ?? null);
        if (c.jeito === 'civil' && g.clipe === null && c.desdeAPancada > 6 && c.desdeOSusto > 6) {
          acompanharRua(c, visao.estradas);
        }
        if (nasceu) novos.add(id);
      }
      for (const grupo of estado.grupos?.lista ?? []) {
        const fila: Corpo[] = [];
        for (const id of grupo.membros) {
          const c = vivos.get(id);
          if (c && c.desdeAPancada >= 7 && c.desdeOGolpe >= 7 && c.desdeOSusto >= 7 &&
            (c.nome.endsWith('.parado') || c.clipe.passada !== undefined)) fila.push(c);
        }
        abrirFileira(fila, novos);
      }
      sujo = true;
    },
    desenhar(q) {
      const novo = nivelDeDetalhe(q.vista.pxPorCelula, nivel, multidao ? DEGRAUS.multidao : DEGRAUS.pessoa);
      if (novo !== nivel) { nivel = novo; corpos.usar(nivel); cargas.usar(nivel); sujo = true; }
      const r = retanguloVisto(q.vista);
      const [a0, b0, a1, b1] = [Math.floor((r.x0 - FOLGA) / DEGRAU) * DEGRAU, Math.floor((r.z0 - FOLGA) / DEGRAU) * DEGRAU, Math.ceil((r.x1 + FOLGA) / DEGRAU) * DEGRAU, Math.ceil((r.z1 + FOLGA) / DEGRAU) * DEGRAU];
      if (a0 !== x0 || b0 !== z0 || a1 !== x1 || b1 !== z1) { x0 = a0; z0 = b0; x1 = a1; z1 = b1; sujo = true; }
      if (!sujo) return;
      sujo = false;
      corpos.limpar(); cargas.limpar();
      for (const c of vivos.values()) {
        if (!aVista(c)) continue;
        corpos.por(c.tipo, c);
        if (c.carga !== null) { if (cargas.tem(c.carga)) cargas.por(c.carga, c); else semModelo.add(`carga:${c.carga}`); }
      }
      for (const c of postos) if (aVista(c)) corpos.por(c.tipo, c, true);
      for (const m of mortos) if (aVista(m.corpo)) corpos.por(m.corpo.tipo, m.corpo);
      corpos.enviar(); cargas.enviar();
      // o proximo quadro ja escolhe o nivel com a conta certa
      multidao = ehMultidao(corpos.quantos, multidao);
    },
    reiniciar() { vivos.clear(); postos.length = 0; mortos.length = 0; semModelo.clear(); multidao = false; sujo = true; },
    get nivel() { return nivel; },
    get fatias() { return [corpos.fatias, cargas.fatias]; },
    descartar() { corpos.descartar(); cargas.descartar(); },
  };
}

/** Duas mãos de circulação no desenho. O centro da célula continua sendo o destino da regra. */
export function acompanharRua(c: Pick<Corpo, 'x0' | 'z0' | 'x1' | 'z1' | 'dx0' | 'dz0' | 'dx1' | 'dz1'>, ruas: VisaoLocal['estradas']): void {
  const x = c.x1 - c.x0, z = c.z1 - c.z0;
  const passo = Math.hypot(x, z);
  const naRua = passo > 0.012 && ruas[`${Math.floor(c.x1)},${Math.floor(c.z1)}`];
  const lado = naRua ? 0.185 / passo : 0;
  // A mão direita da marcha muda aos poucos nas curvas e cede ao parar.
  c.dx1 = 0.56 * c.dx0 - 0.44 * z * lado;
  c.dz1 = 0.56 * c.dz0 + 0.44 * x * lado;
}

// Só os corpos visíveis dão a extensão da fileira. Abrir as pontas e
// escalonar as linhas pelo centro evita a troca de lado a cada célula.
export function abrirFileira(fila: Corpo[], novos: ReadonlySet<string>): void {
  if (fila.length < 2) return;
  // Vizinho distante ou separado por uma rua não puxa a formação.
  // O índice local limita cada consulta a nove células, mesmo em multidões.
  const porCasa = new Map<string, Corpo[]>();
  for (const c of fila) {
    const chave = String(Math.floor(c.x1)) + ',' + String(Math.floor(c.z1));
    const casa = porCasa.get(chave);
    if (casa) casa.push(c); else porCasa.set(chave, [c]);
  }
  for (const c of fila) {
    let x = 0, z = 0, n = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const casa = porCasa.get(String(Math.floor(c.x1) + i) + ',' + String(Math.floor(c.z1) + j));
      if (casa) for (const v of casa) {
        if (c === v || Math.hypot(v.x1 - c.x1, v.z1 - c.z1) > 1.65) continue;
        x += v.x1; z += v.z1; n++;
      }
    }
    if (!n) continue;
    x /= n; z /= n;
    const lateral = Math.tanh(2.1 * (c.x1 - x));
    const fundo = Math.tanh(2.2 * (c.z1 - z));
    const dx = 0.15 * lateral + 0.15 * fundo, dz = 0.26 * fundo;
    const k = novos.has(c.id) ? 1 : 0.34;
    c.dx1 = c.dx0 + k * (dx - c.dx0);
    c.dz1 = c.dz0 + k * (dz - c.dz0);
    if (k === 1) { c.dx0 = c.dx1; c.dz0 = c.dz1; }
  }
}
