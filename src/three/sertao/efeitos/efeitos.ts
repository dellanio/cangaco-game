// De onde nasce cada particula: chamine de casa que trabalha, passo de cavalo, martelada, pancada, casa que cai. So le.
import type { Scene } from 'three';
import { FSM_EM_CARGA } from '../../../sim/carga';
import type { GameState } from '../../../sim/state';
import type { Acervo } from '../acervo';
import type { CamadaDeGente } from '../gente/camada';
import type { Ambiente } from '../materia/ambiente';
import type { Alturas } from '../mundo/alturas';
import type { Fumaca } from '../mundo/cenario';
import type { Quadro } from '../nucleo/camada';
import type { VisaoLocal } from '../ponte/visao-local';
import type { CamadaDePredios } from '../predios/camada';
import { focosDaCasa } from './focos';
import type { Foco } from './focos';
import { bocaDoCano, marcaDoGolpe } from './golpes';
import type { Golpe } from './golpes';
import { JEITO, Particulas } from './particulas';
import { DEPOIS_DO_CLARAO, RECEITA } from './receitas';
import type { Receita } from './receitas';

/** Segundos de jogo entre dois bafos da mesma chamine. */
const BAFO = 0.34;
/** O mesmo, no fogao de uma casa do cenario: fumaca rala, de quem so cozinha. */
const BAFO_DO_FOGAO = 0.62;
/** Segundos de jogo entre duas linguas de fogo da mesma casa. */
const ENTRE_CHAMAS = 0.035;
/** Quanto o furo do tiro perdido sai da linha do tiro, em celulas. */
const DE_LADO = 0.40;
/** Passos em que o entulho ainda fumega. */
const FUMEGA = 260;
const COR = { contato: [1.0, 0.95, 0.48], fio: [1.0, 0.87, 0.44], fumaca: [0.62, 0.57, 0.51], fuligem: [0.10, 0.085, 0.075], poeira: [0.55, 0.40, 0.26], lasca: [0.42, 0.26, 0.13], sangue: [0.30, 0.03, 0.02], fogo: [1.0, 0.24, 0.025], brasa: [1.0, 0.62, 0.20], aco: [1.0, 0.93, 0.74], luz: [0.88, 0.95, 1.0], polvora: [0.86, 0.83, 0.77], clarao: [1.0, 0.72, 0.22], po: [0.80, 0.66, 0.47], torrao: [0.34, 0.20, 0.10], monte: [0.40, 0.25, 0.135], caco: [0.95, 0.90, 0.78], pancada: [1.0, 0.80, 0.28], mortal: [0.90, 0.10, 0.04], vento: [0.80, 0.88, 0.94] } as const;

export interface Efeitos {
  readonly particulas: Particulas;
  /** Quantos de cada a tela mostrou desde o comeco da partida: bate com os eventos da simulacao, um por um. */
  readonly contas: Readonly<Record<Golpe['tipo'] | 'amigo', number>>;
  /** Sem ela, o passo comum nao levanta poeira. */
  poeiraDePasso: boolean;
  sincronizar(antes: GameState | null, estado: GameState, visao: VisaoLocal, golpes: readonly Golpe[]): void;
  /** `fogoes`: as chamines do cenario que estao a vista. */
  desenhar(q: Quadro, fogoes: readonly Fumaca[]): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarEfeitos(cena: Scene, a: Ambiente, acervo: Acervo, alturas: Alturas, predios: CamadaDePredios, gente: CamadaDeGente): Efeitos {
  const p = new Particulas(cena, a);
  const relogio = new Map<string, number>();
  /** Onde cada casa estava no passo anterior: a que caiu ja saiu do estado quando o aviso chega. */
  const casas = new Map<string, { readonly x: number; readonly z: number; readonly lado: number }>();
  const s = (m: number): number => (p.acaso() - 0.5) * 2 * m;
  const focos = new Map<string, readonly Foco[]>();
  function queimamEm(tipo: string): readonly Foco[] {
    let f = focos.get(tipo);
    if (f === undefined) { const m = acervo.predios.get(tipo); f = m === undefined ? [] : focosDaCasa(m); focos.set(tipo, f); }
    return f;
  }
  const agora = (): number => a.uTempo.value;
  function poeira(x: number, z: number, quantas: number, raio: number, forca: number): void {
    for (let i = 0; i < quantas; i += 1) p.nascer(agora(), JEITO.poeira, x + s(raio), alturas.em(x, z) + 0.05, z + s(raio), s(0.25), 0.18 + p.acaso() * 0.2, s(0.2), 0.7 + p.acaso() * 0.6, 0.06, 0.22 + raio * 0.3, ...COR.poeira, forca);
  }
  function lascas(x: number, y: number, z: number, quantas: number, cor: readonly [number, number, number]): void {
    for (let i = 0; i < quantas; i += 1) p.nascer(agora(), JEITO.lasca, x + s(0.05), y + s(0.05), z + s(0.05), s(0.9), 0.7 + p.acaso() * 0.7, s(0.9), 0.45 + p.acaso() * 0.25, 0.03, 0.022, ...cor, 1);
  }
  type Cor = readonly [number, number, number];
  /** Uma particula da receita, ja com o tamanho dela. `espera`: segundos ate aparecer. */
  const soltar = (r: Receita, x: number, y: number, z: number, vx: number, vy: number, vz: number, cor: Cor, giro: number | null = null, espera = 0): void =>
    p.nascer(agora() + espera, r.jeito, x, y, z, vx, vy, vz, r.vida * (r.jeito === JEITO.poeira ? 0.85 + p.acaso() * 0.3 : 1), r.r0, r.r1, ...cor, r.forca, giro);
  /** O giro da marca na tela: o norte do mapa e o alto dela. */
  const naTela = (dx: number, dz: number): number => Math.atan2(-dz, dx) / (Math.PI * 2);
  const respingo = (g: Golpe, y: number, quantas: number): void => {
    for (let i = 0; i < quantas; i += 1) soltar(RECEITA.lasca, g.x + s(0.05), y + 0.6 + s(0.05), g.z + s(0.05), g.dx * 1.5 + s(0.45), 0.6 + p.acaso() * 0.7, g.dz * 1.5 + s(0.45), COR.sangue);
  };
  /** O tiro que se perdeu: o chao salta atras de quem escapou, e o furo fica. So onde este lado ve. */
  function furar(x: number, z: number, dx: number, dz: number, visao: VisaoLocal): void {
    if (!visao.vejo(x, z)) return;
    soltar(RECEITA.cova, x, alturas.em(x, z), z, 0, 0, 0, COR.monte);
    for (let i = 0; i < 4; i += 1) soltar(RECEITA.torrao, x + s(0.04), alturas.em(x, z) + 0.05, z + s(0.04), dx * 0.5 + s(0.45), 1.0 + p.acaso() * 0.6, dz * 0.5 + s(0.45), COR.torrao);
    poeira(x, z, 2, 0.06, 0.7);
  }
  /** Um golpe, uma resposta. O acerto deixa a marca da arma no corpo; o erro, so o vento da lamina na frente de quem bateu; no chao, so terra; quem cai levanta po. */
  function golpear(g: Golpe, visao: VisaoLocal): void {
    const y = alturas.em(g.x, g.z);
    if (g.tipo === 'disparo') {
      if (g.arma !== 'virote') return;
      const boca = bocaDoCano(g.x, g.z, g.dx, g.dz); const { x, z } = boca; const alto = y + boca.alto;
      soltar(RECEITA.clarao, x, alto, z, 0, 0, 0, COR.clarao, naTela(g.dx, g.dz));
      for (let i = 0; i < 4; i += 1) soltar(RECEITA.fumacaDoTiro, x + g.dx * i * 0.13, alto, z + g.dz * i * 0.13, g.dx * (0.75 - i * 0.12) + s(0.08), 0.14 + p.acaso() * 0.14, g.dz * (0.75 - i * 0.12) + s(0.08), COR.polvora);
      for (let i = 0; i < 3; i += 1) soltar(RECEITA.fagulha, x, alto, z, g.dx * 1.6 + s(0.7), 0.4 + p.acaso() * 0.6, g.dz * 1.6 + s(0.7), COR.brasa);
    } else if (g.tipo === 'acerto') {
      const marca = marcaDoGolpe(g.arma, gente.vivos.get(g.de)?.jeito ?? null); const rumo = naTela(g.dx, g.dz);
      // o talho atravessa o corpo; a estocada e o jato da bala vao no rumo do golpe; a pedra quebra de qualquer jeito
      const giro = marca === 'talho' ? rumo + 0.25 + s(0.08) : marca === 'pedrada' ? p.acaso() : rumo;
      // o leque da bala passa do corpo: nasce onde ela entra
      const avanca = marca === 'pancada' ? 0.16 : -0.12;
      soltar(RECEITA[marca], g.x + g.dx * avanca, y + 0.58, g.z + g.dz * avanca, 0, 0, 0, g.matou ? COR.mortal : marca === 'pedrada' ? COR.caco : marca === 'pancada' ? COR.pancada : COR.fio, giro);
      if (marca === 'pedrada') for (let i = 0; i < 4; i += 1) soltar(RECEITA.estilhaco, g.x - g.dx * 0.12, y + 0.58, g.z - g.dz * 0.12, -g.dx * 0.7 + s(0.7), 0.5 + p.acaso() * 0.6, -g.dz * 0.7 + s(0.7), COR.caco);
      if (marca === 'pancada') for (let i = 0; i < 2; i += 1) soltar(RECEITA.saidaDoTiro, g.x + g.dx * 0.22, y + 0.55, g.z + g.dz * 0.22, g.dx * (0.9 + i * 0.5) + s(0.12), 0.15, g.dz * (0.9 + i * 0.5) + s(0.12), COR.po);
      respingo(g, y, g.matou ? 6 : 3);
      soltar(RECEITA.contato, g.x - g.dx * 0.14, y + 0.60, g.z - g.dz * 0.14, 0, 0, 0, COR.contato, p.acaso());
      for (let i = 0; i < 2; i += 1) soltar(RECEITA.poeiraDoGolpe, g.x + g.dx * (0.05 + i * 0.12) + s(0.08), y + 0.05, g.z + g.dz * (0.05 + i * 0.12) + s(0.06), g.dx * 0.35 + s(0.12), 0.10, g.dz * 0.35 + s(0.10), COR.po, null, DEPOIS_DO_CLARAO);
      // o corpo bate no chao meio segundo depois
      if (g.matou) for (let i = 0; i < 3; i += 1) soltar(RECEITA.poeiraDaQueda, g.x + g.dx * 0.25 + s(0.22), y + 0.06, g.z + g.dz * 0.25 + s(0.16), s(0.3), 0.12, s(0.22), COR.po, null, 0.5);
    } else if (g.tipo === 'erro') {
      // o arco nasce na mao de quem bateu e nao chega ao corpo do outro: a marca quente e so de quem apanhou
      const quem = g.arma === 'corpo' ? gente.vivos.get(g.de) : undefined;
      const [x, z] = quem === undefined ? [g.x - g.dx * 0.75, g.z - g.dz * 0.75] : [quem.x1 + g.dx * 0.22, quem.z1 + g.dz * 0.22];
      if (g.arma === 'corpo') soltar(RECEITA.erro, x, y + 0.55, z, 0, 0, 0, COR.vento, naTela(g.dx, g.dz));
      // atras de quem escapou e um pouco para o lado: na linha do tiro, o corpo dele taparia o furo
      else { const lado = p.acaso() < 0.5 ? DE_LADO : -DE_LADO; furar(g.x + g.dx * 0.42 - g.dz * lado, g.z + g.dz * 0.42 + g.dx * lado, g.dx, g.dz, visao); }
    } else if (g.tipo === 'chao') furar(g.x + g.dx * 0.08, g.z + g.dz * 0.08, g.dx, g.dz, visao);
    else if (g.tipo === 'casa') { lascas(g.x, y + 0.55, g.z, 3, COR.lasca); poeira(g.x - g.dx * 0.1, g.z - g.dz * 0.1, 1, 0.08, 0.6); }
    else for (let i = 0; i < 14; i += 1) { const v = (i / 14) * Math.PI * 2; p.nascer(agora(), JEITO.fagulha, g.x + Math.cos(v) * 0.3, y + 0.2 + p.acaso() * 0.5, g.z + Math.sin(v) * 0.3, Math.cos(v) * 0.35, 1.5 + p.acaso() * 0.6, Math.sin(v) * 0.35, 0.7 + p.acaso() * 0.4, 0.05, 0.02, ...COR.luz, 1); }
  }
  /** O po da carreira sai de tras do casco, e fica para tras. */
  function carreira(x: number, z: number, giro: number, quantas: number, raio: number): void {
    const [tx, tz] = [-Math.sin(giro), -Math.cos(giro)];
    for (let i = 0; i < quantas; i += 1) soltar(RECEITA.poeiraDaCarreira, x + tx * (0.2 + i * 0.14) + s(raio), alturas.em(x, z) + 0.06, z + tz * (0.2 + i * 0.14) + s(raio), tx * 0.25 + s(0.12), 0.16 + p.acaso() * 0.14, tz * 0.25 + s(0.12), COR.po);
  }
  const zeradas = (): Record<Golpe['tipo'] | 'amigo', number> => ({ disparo: 0, acerto: 0, erro: 0, chao: 0, casa: 0, conversao: 0, amigo: 0 });
  let contas = zeradas();
  let poeiraDePasso = true;
  return {
    particulas: p,
    get contas() { return contas; },
    get poeiraDePasso() { return poeiraDePasso; },
    set poeiraDePasso(sim) { poeiraDePasso = sim; },
    sincronizar(antes, estado, visao, golpes) {
      if (antes === null) return;
      for (const e of estado.events) {
        if (e.type === 'building-demolished') {
          const v = casas.get(e.predio);
          if (v !== undefined && (v.lado === visao.lado || visao.vejo(v.x, v.z))) for (let i = 0; i < 12; i += 1) poeira(v.x + s(1.2), v.z + s(0.9), 3, 0.5, 0.75);
        }
      }
      p.golpe = true;
      for (const g of golpes) { contas[g.tipo] += 1; if (g.amigo) contas.amigo += 1; golpear(g, visao); }
      p.golpe = false;
      casas.clear();
      for (const v of predios.naTela.values()) casas.set(v.id, { x: v.cx, z: v.cz, lado: v.lado });
      // marca de martelo e casco, no ritmo da regra e nao do quadro
      for (const c of gente.vivos.values()) {
        const corre = c.nome.endsWith('.correr') || c.nome.endsWith('.marchar');
        const passou = Math.floor(c.fase0 * 2) !== Math.floor(c.fase1 * 2);
        // a investida corre dentro da propria poeira, em qualquer perfil: e o que a separa da marcha
        if (corre && estado.unidades.porId[c.id]?.fsm === FSM_EM_CARGA) carreira(c.x1 + c.dx1, c.z1 + c.dz1, c.g1, 2, 0.12);
        // o cavalo a galope tambem: e por ela que se ve de longe de onde vem a cavalaria
        // um bafo por passo, e mais dois quando o casco bate: a trilha nao abre buraco
        else if (corre && c.familia === 'montado' && c.nome.endsWith('.correr')) carreira(c.x1 + c.dx1, c.z1 + c.dz1, c.g1, passou ? 3 : 1, 0.08);
        else if (!poeiraDePasso && corre) continue;
        else if (corre && passou && c.familia === 'montado') poeira(c.x1 + c.dx1, c.z1 + c.dz1, 2, 0.12, 0.42);
        else if (corre && passou && gente.vivos.size < 200) poeira(c.x1 + c.dx1, c.z1 + c.dz1, 1, 0.05, 0.22);
        else if (c.nome === 'civil.martelar' && passou) lascas(c.x1 + Math.sin(c.g1) * 0.3, alturas.em(c.x1, c.z1) + 0.42, c.z1 + Math.cos(c.g1) * 0.3, 2, COR.lasca);
      }
    },
    desenhar(q, fogoes) {
      const dt = q.deltaDoJogoMs / 1000;
      if (dt > 0) for (const v of predios.naTela.values()) {
        const ancora = acervo.predios.get(v.tipo)?.ancoras['fumaca'];
        const queima = v.estado === 'em-chamas';
        if ((!v.anda || ancora === undefined) && !queima) continue;
        const t = (relogio.get(v.id) ?? p.acaso() * BAFO) - dt;
        if (t > 0) { relogio.set(v.id, t); continue; }
        relogio.set(v.id, (queima ? ENTRE_CHAMAS : BAFO) * (0.8 + p.acaso() * 0.4));
        const y = alturas.em(v.cx, v.cz);
        if (queima) {
          const focos = queimamEm(v.tipo);
          const foco = focos[Math.floor(p.acaso() * focos.length)];
          if (foco === undefined) continue;
          const x = v.cx + foco[0] + s(0.26); const z = v.cz + foco[2] + s(0.12); const alto = y + foco[1];
          // quanto pior a casa, maior o fogo
          const forte = 0.75 + v.dano * 0.5;
          p.nascer(agora(), JEITO.chama, x, alto + 0.16, z, 0, 0.30 + p.acaso() * 0.25, 0, 0.55 + p.acaso() * 0.35, (0.22 + p.acaso() * 0.20) * forte, 0, ...COR.fogo, 0.96);
          if (p.acaso() < 0.27) p.nascer(agora(), JEITO.bafo, x, alto + 0.5, z, s(0.1), 0.75, 0, 2.6, 0.16, 0.80, ...COR.fuligem, 0.62);
          if (p.acaso() < 0.07) p.nascer(agora(), JEITO.fagulha, x, alto + 0.3, z, s(0.5), 1.4 + p.acaso(), s(0.3), 0.9, 0.028, 0.012, ...COR.fogo, 1);
        } else if (ancora !== undefined) {
          p.nascer(agora(), JEITO.chamine, v.cx + ancora.x + s(0.03), y + ancora.y, v.cz + ancora.z + s(0.03), s(0.04), 0.46 + p.acaso() * 0.12, 0, 3.8 + p.acaso(), 0.115, 0.62, ...COR.fumaca, 0.76);
        }
      }
      if (dt > 0) for (const f of fogoes) {
        const t = (relogio.get(f.chave) ?? p.acaso() * BAFO_DO_FOGAO) - dt;
        if (t > 0) { relogio.set(f.chave, t); continue; }
        relogio.set(f.chave, BAFO_DO_FOGAO * (0.8 + p.acaso() * 0.4));
        p.nascer(agora(), JEITO.chamine, f.x + s(0.03), f.y, f.z + s(0.03), s(0.04), 0.40 + p.acaso() * 0.12, 0, 3.6 + p.acaso(), 0.10, 0.58, ...COR.fumaca, 0.78);
      }
      if (dt > 0) for (const r of predios.ruinas) {
        if (r.idade > FUMEGA) { relogio.delete(r.id); continue; }
        const t = (relogio.get(r.id) ?? 0) - dt;
        if (t > 0) { relogio.set(r.id, t); continue; }
        relogio.set(r.id, 0.4 + p.acaso() * 0.4);
        p.nascer(agora(), JEITO.bafo, r.cx + s((r.lote.x1 - r.lote.x0) * 0.3), alturas.em(r.cx, r.cz) + 0.2, r.cz + s((r.lote.z1 - r.lote.z0) * 0.25), s(0.05), 0.5, 0, 3, 0.12, 0.6, ...COR.fuligem, 0.4 * (1 - r.idade / FUMEGA));
      }
      p.enviar(agora());
    },
    reiniciar() { relogio.clear(); casas.clear(); contas = zeradas(); p.limpar(); },
    descartar() { p.descartar(); },
  };
}
