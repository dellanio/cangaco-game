// De onde nasce cada particula: chamine de casa que trabalha, passo de cavalo, martelada, pancada, casa que cai. So le.
import type { Scene } from 'three';
import type { GameState } from '../../../sim/state';
import type { Acervo } from '../acervo';
import type { CamadaDeGente } from '../gente/camada';
import type { Ambiente } from '../materia/ambiente';
import type { Alturas } from '../mundo/alturas';
import type { Quadro } from '../nucleo/camada';
import type { VisaoLocal } from '../ponte/visao-local';
import type { CamadaDePredios } from '../predios/camada';
import { JEITO, Particulas } from './particulas';

/** Segundos de jogo entre dois bafos da mesma chamine. */
const BAFO = 0.34;
/** Passos em que o entulho ainda fumega. */
const FUMEGA = 260;
const COR = { fumaca: [0.62, 0.57, 0.51], fuligem: [0.10, 0.085, 0.075], poeira: [0.55, 0.40, 0.26], lasca: [0.42, 0.26, 0.13], sangue: [0.30, 0.03, 0.02], fogo: [1.0, 0.36, 0.06] } as const;

export interface Efeitos {
  readonly particulas: Particulas;
  sincronizar(antes: GameState | null, estado: GameState, visao: VisaoLocal): void;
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
  const agora = (): number => a.uTempo.value;
  function poeira(x: number, z: number, quantas: number, raio: number, forca: number): void {
    for (let i = 0; i < quantas; i += 1) p.nascer(agora(), JEITO.poeira, x + s(raio), alturas.em(x, z) + 0.05, z + s(raio), s(0.25), 0.18 + p.acaso() * 0.2, s(0.2), 0.7 + p.acaso() * 0.6, 0.06, 0.22 + raio * 0.3, ...COR.poeira, forca);
  }
  function lascas(x: number, y: number, z: number, quantas: number, cor: readonly [number, number, number]): void {
    for (let i = 0; i < quantas; i += 1) p.nascer(agora(), JEITO.lasca, x + s(0.05), y + s(0.05), z + s(0.05), s(0.9), 0.7 + p.acaso() * 0.7, s(0.9), 0.45 + p.acaso() * 0.25, 0.03, 0.022, ...cor, 1);
  }
  return {
    particulas: p,
    sincronizar(antes, estado, visao) {
      if (antes === null) return;
      for (const e of estado.events) {
        if (e.type === 'unit-struck' && e.acertou) {
          const c = gente.vivos.get(e.alvo);
          if (c !== undefined) { poeira(c.x1, c.z1, 2, 0.1, 0.4); lascas(c.x1, alturas.em(c.x1, c.z1) + 0.6, c.z1, 4, COR.sangue); }
        } else if (e.type === 'building-demolished') {
          const v = casas.get(e.predio);
          if (v !== undefined && (v.lado === visao.lado || visao.vejo(v.x, v.z))) for (let i = 0; i < 12; i += 1) poeira(v.x + s(1.2), v.z + s(0.9), 3, 0.5, 0.75);
        }
      }
      casas.clear();
      for (const v of predios.naTela.values()) casas.set(v.id, { x: v.cx, z: v.cz, lado: v.lado });
      // marca de martelo e casco, no ritmo da regra e nao do quadro
      for (const c of gente.vivos.values()) {
        const corre = c.nome.endsWith('.correr') || c.nome.endsWith('.marchar');
        const passou = Math.floor(c.fase0 * 2) !== Math.floor(c.fase1 * 2);
        if (corre && passou && c.familia === 'montado') poeira(c.x1, c.z1, 2, 0.12, 0.42);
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
        relogio.set(v.id, (queima ? 0.12 : BAFO) * (0.8 + p.acaso() * 0.4));
        const y = alturas.em(v.cx, v.cz);
        if (queima) {
          const x = v.cx + s((v.lote.x1 - v.lote.x0) * 0.32); const z = v.cz + s(0.5);
          p.nascer(agora(), JEITO.bafo, x, y + 1.3, z, s(0.1), 0.75, 0, 2.6, 0.16, 0.75, ...COR.fuligem, 0.62);
          for (let i = 0; i < 2; i += 1) p.nascer(agora(), JEITO.poeira, x + s(0.2), y + 1.1 + p.acaso() * 0.3, z + 0.1, s(0.08), 0.7, 0, 0.5, 0.18, 0.05, ...COR.fogo, 0.9);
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
    reiniciar() { relogio.clear(); casas.clear(); p.limpar(); },
    descartar() { p.descartar(); },
  };
}
