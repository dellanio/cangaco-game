// De onde nasce cada particula: chamine de casa que trabalha, passo de cavalo, martelada, pancada, casa que cai. So le.
import type { Scene } from 'three';
import { FSM_EM_CARGA } from '../../../sim/carga';
import type { GameState } from '../../../sim/state';
import type { Acervo } from '../acervo';
import type { CamadaDeGente } from '../gente/camada';
import type { Ambiente } from '../materia/ambiente';
import type { Alturas } from '../mundo/alturas';
import type { Quadro } from '../nucleo/camada';
import type { VisaoLocal } from '../ponte/visao-local';
import type { CamadaDePredios } from '../predios/camada';
import { focosDaCasa } from './focos';
import type { Foco } from './focos';
import type { Golpe } from './golpes';
import { JEITO, Particulas } from './particulas';

/** Segundos de jogo entre dois bafos da mesma chamine. */
const BAFO = 0.34;
/** Segundos de jogo entre duas linguas de fogo da mesma casa. */
const ENTRE_CHAMAS = 0.035;
/** Passos em que o entulho ainda fumega. */
const FUMEGA = 260;
const COR = { fumaca: [0.62, 0.57, 0.51], fuligem: [0.10, 0.085, 0.075], poeira: [0.55, 0.40, 0.26], lasca: [0.42, 0.26, 0.13], sangue: [0.30, 0.03, 0.02], fogo: [1.0, 0.24, 0.025], brasa: [1.0, 0.62, 0.20], aco: [1.0, 0.93, 0.74], luz: [0.88, 0.95, 1.0], polvora: [0.80, 0.77, 0.72] } as const;

export interface Efeitos {
  readonly particulas: Particulas;
  /** Quantos de cada a tela mostrou desde o comeco da partida: bate com os eventos da simulacao, um por um. */
  readonly contas: Readonly<Record<Golpe['tipo'] | 'amigo', number>>;
  /** Sem ela, o passo comum nao levanta poeira. */
  poeiraDePasso: boolean;
  sincronizar(antes: GameState | null, estado: GameState, visao: VisaoLocal, golpes: readonly Golpe[]): void;
  desenhar(q: Quadro): void;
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
  const faisca = (x: number, y: number, z: number, quantas: number, cor: readonly [number, number, number], forca: number): void => {
    for (let i = 0; i < quantas; i += 1) p.nascer(agora(), JEITO.fagulha, x + s(0.03), y + s(0.03), z + s(0.03), s(1.3), 0.5 + p.acaso() * 0.9, s(1.3), 0.16 + p.acaso() * 0.12, 0.05, 0.02, ...cor, forca);
  };
  /** Um golpe, uma resposta. Acerto suja de vermelho; erro risca claro do lado; no chao, so terra. */
  function golpear(g: Golpe): void {
    const y = alturas.em(g.x, g.z);
    if (g.tipo === 'disparo') {
      if (g.arma !== 'virote') return;
      const [x, z] = [g.x + g.dx * 0.5, g.z + g.dz * 0.5];
      faisca(x, y + 0.62, z, 4, COR.brasa, 1);
      for (let i = 0; i < 3; i += 1) p.nascer(agora(), JEITO.bafo, x + g.dx * i * 0.09, y + 0.62, z + g.dz * i * 0.09, g.dx * (0.7 - i * 0.2) + s(0.1), 0.16 + p.acaso() * 0.12, g.dz * (0.7 - i * 0.2) + s(0.1), 0.9 + p.acaso() * 0.4, 0.05, 0.24, ...COR.polvora, 0.6);
    } else if (g.tipo === 'acerto') {
      poeira(g.x, g.z, 2, 0.1, 0.4);
      for (let i = 0; i < 4; i += 1) p.nascer(agora(), JEITO.lasca, g.x + s(0.05), y + 0.6 + s(0.05), g.z + s(0.05), g.dx * 0.6 + s(0.6), 0.7 + p.acaso() * 0.7, g.dz * 0.6 + s(0.6), 0.45 + p.acaso() * 0.25, 0.03, 0.022, ...COR.sangue, 1);
    } else if (g.tipo === 'erro') {
      // a lamina passa ao lado: a faisca sai fora do corpo, nunca em cima dele
      if (g.arma === 'corpo') faisca(g.x - g.dz * 0.3 - g.dx * 0.2, y + 0.55, g.z + g.dx * 0.3 - g.dz * 0.2, 3, COR.aco, 0.9);
      else poeira(g.x + g.dx * 0.42, g.z + g.dz * 0.42, 2, 0.06, 0.5);
    } else if (g.tipo === 'chao') poeira(g.x + g.dx * 0.08, g.z + g.dz * 0.08, 3, 0.07, 0.6);
    else if (g.tipo === 'casa') { lascas(g.x, y + 0.55, g.z, 3, COR.lasca); poeira(g.x - g.dx * 0.1, g.z - g.dz * 0.1, 1, 0.08, 0.45); }
    else for (let i = 0; i < 14; i += 1) { const v = (i / 14) * Math.PI * 2; p.nascer(agora(), JEITO.fagulha, g.x + Math.cos(v) * 0.3, y + 0.2 + p.acaso() * 0.5, g.z + Math.sin(v) * 0.3, Math.cos(v) * 0.35, 1.5 + p.acaso() * 0.6, Math.sin(v) * 0.35, 0.7 + p.acaso() * 0.4, 0.05, 0.02, ...COR.luz, 1); }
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
      for (const g of golpes) { contas[g.tipo] += 1; if (g.amigo) contas.amigo += 1; golpear(g); }
      p.golpe = false;
      casas.clear();
      for (const v of predios.naTela.values()) casas.set(v.id, { x: v.cx, z: v.cz, lado: v.lado });
      // marca de martelo e casco, no ritmo da regra e nao do quadro
      for (const c of gente.vivos.values()) {
        const corre = c.nome.endsWith('.correr') || c.nome.endsWith('.marchar');
        const passou = Math.floor(c.fase0 * 2) !== Math.floor(c.fase1 * 2);
        // a investida corre dentro da propria poeira, em qualquer perfil: e o que a separa da marcha
        if (corre && estado.unidades.porId[c.id]?.fsm === FSM_EM_CARGA) poeira(c.x1, c.z1, 3, 0.16, 0.7);
        else if (!poeiraDePasso && corre) continue;
        else if (corre && passou && c.familia === 'montado') poeira(c.x1, c.z1, 2, 0.12, 0.42);
        else if (corre && passou && gente.vivos.size < 200) poeira(c.x1, c.z1, 1, 0.05, 0.22);
        else if (c.nome === 'civil.martelar' && passou) lascas(c.x1 + Math.sin(c.g1) * 0.3, alturas.em(c.x1, c.z1) + 0.42, c.z1 + Math.cos(c.g1) * 0.3, 2, COR.lasca);
      }
    },
    desenhar(q) {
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
          p.nascer(agora(), JEITO.bafo, v.cx + ancora.x + s(0.03), y + ancora.y, v.cz + ancora.z + s(0.03), s(0.04), 0.46 + p.acaso() * 0.12, 0, 3.2 + p.acaso(), 0.09, 0.46, ...COR.fumaca, 0.58);
        }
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
