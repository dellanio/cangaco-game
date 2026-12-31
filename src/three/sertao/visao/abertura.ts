import { PX_POR_CELULA } from './camera';
import type { Vista } from './camera';

interface Ponto { readonly gx: number; readonly gy: number }

/** A entrada recebe somente o patrimônio local, sem objetivos ou contatos na névoa. */
export function aberturaDaFase(v: Vista, pontos: readonly Ponto[], vila: boolean): (Ponto & { zoom: number; recolher: boolean }) | null {
  if (pontos.length === 0) return null;
  const xs = pontos.map(p => p.gx);
  const zs = pontos.map(p => p.gy);
  const oeste = Math.min(...xs);
  const leste = Math.max(...xs);
  const norte = Math.min(...zs);
  const sul = Math.max(...zs);
  const seno = Math.sin(v.inclinacao * Math.PI / 180);
  // A mesa militar inicia recolhida. Reserva adicional ao norte para telhados e relevo.
  // Em povoados estreitos e compridos, manter as duas pontas visíveis com a mesa fechada.
  const alongada = vila && pontos.length >= 4 && sul - norte > (leste - oeste) * 1.25;
  const topo = alongada ? 124 : vila ? 152 : 104;
  const recolher = alongada || vila && (sul - norte + 2) * seno * 25 > v.altura - topo - 288;
  const base = alongada ? 74 : vila && !recolher ? 288 : 96;
  const lateral = 312;
  const zoom = Math.max(PX_POR_CELULA.min, Math.min(PX_POR_CELULA.inicial,
    Math.floor((v.largura - lateral - 180) / (leste - oeste + 2)),
    Math.floor((v.altura - topo - base) / ((sul - norte + 2) * seno))));
  return {
    gx: (oeste + leste) / 2 - (lateral - 180) / (2 * zoom),
    gy: (norte + sul) / 2 + (base - topo) / (2 * zoom * seno),
    zoom, recolher,
  };
}
