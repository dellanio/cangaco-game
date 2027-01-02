import { noEixoDaVista, PX_POR_CELULA } from './camera';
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
  // A câmera para uma célula antes da margem oeste. Se nem a maior
  // ampliação que cabe entre as abas e o estoque afasta a casa do papel,
  // reservamos altura para os objetivos e soltamos o espaço da mesa.
  const compacto = v.largura <= 1500 || v.altura <= 860;
  const limitePapel = compacto ? 238 : 316;
  const escalaAberta = Math.min(PX_POR_CELULA.inicial, (v.altura - 152 - 288) / ((sul - norte + 2) * seno));
  const sobObjetivos = vila && !alongada && (oeste - 1) * escalaAberta < limitePapel + 12;
  // Quando a fileira sul também está à esquerda, ela precisa de espaço
  // acima do relógio. Afaste um pouco em vez de escondê-la atrás da mesa.
  const escalaLateral = (v.largura - 312 - 180) / (leste - oeste + 2);
  const entreIlhas = sobObjetivos && pontos.some(p => p.gy > (norte + sul) / 2 &&
    (p.gx - 0.5) * Math.min(escalaLateral, PX_POR_CELULA.inicial) < (compacto ? 271 : 322));
  const topo = entreIlhas ? 250 : sobObjetivos ? 296 : vila ? 152 : 104;
  const recolher = sobObjetivos || alongada || vila && (sul - norte + 2) * seno * 25 > v.altura - topo - 288;
  // No zoom mínimo dividir a sobra entre o estoque e o botão de reabrir a mesa.
  const base = alongada ? 68 : entreIlhas || vila && !recolher ? 288 : 96;
  const lateral = alongada ? (compacto ? 228 : 316) : 312;
  const direita = alongada ? 268 : 180;
  const limiteLeste = sobObjetivos ? Math.floor((v.largura - direita) / Math.max(1, leste)) : PX_POR_CELULA.inicial;
  const zoom = Math.max(PX_POR_CELULA.min, Math.min(PX_POR_CELULA.inicial, limiteLeste,
    Math.floor((v.largura - lateral - direita) / (leste - oeste + 2)),
    Math.floor((v.altura - topo - base) / ((sul - norte + 2) * seno))));
  return {
    gx: (oeste + leste) / 2 - (lateral - direita) / (2 * zoom),
    gy: (norte + sul) / 2 + (base - topo) / (2 * zoom * seno),
    zoom, recolher,
  };
}

/** Enquadra o núcleo já construído entre as abas da mesa e o alto da tela.
 * Recebe somente os cantos dos lotes do jogador, medidos em células. */
export function aberturaDaMesa(v: Vista, cantos: readonly Ponto[], topoDaMesa: number): (Ponto & { zoom: number }) | null {
  if (cantos.length < 4 || topoDaMesa <= 0 || topoDaMesa > v.altura) return null;
  const xs = cantos.map(p => p.gx + 0.5);
  const zs = cantos.map(p => p.gy + 0.5);
  const oeste = Math.min(...xs), leste = Math.max(...xs);
  const norte = Math.min(...zs), sul = Math.max(...zs);
  const seno = Math.sin(v.inclinacao * Math.PI / 180);
  // Margem para cumeeiras, bandeiras e chão sob a última fileira.
  const altura = (sul - norte + 1) * seno + 3.1;
  const largura = leste - oeste + 3;
  const zoom = Math.max(PX_POR_CELULA.min, Math.min(v.pxPorCelula,
    Math.floor((topoDaMesa - 34) / altura), Math.floor((v.largura - 420) / largura)));
  // Não roubar o foco para mostrar postos espalhados nem mexer na vila pequena.
  if ((zoom === v.pxPorCelula && altura * zoom < topoDaMesa - 64) || largura * zoom > v.largura - 320 || altura * zoom > topoDaMesa + 20) return null;
  // Descontar parte da faixa de estoque, sem empurrar a última porta para a mesa.
  const folga = Math.max(0, topoDaMesa - altura * zoom);
  const faixa = Math.min(17, folga * 0.4);
  return {
    gx: (oeste + leste) / 2 - 0.5,
    gy: (norte + sul) / 2 - 0.5 + ((v.altura - topoDaMesa - 2 * faixa) / zoom - 2.35) / (2 * seno),
    zoom,
  };
}

/** A entrada prioriza o núcleo conectado do jogador. Um posto remoto não
 * deve reduzir o casario inteiro a miniaturas. Nunca consulta o adversário. */
export function comporEntrada(v: Vista, pontos: readonly Ponto[], vila: boolean) {
  const inclinacao = vila ? 35 : 46;
  const restantes = new Set(pontos);
  let nucleo: Ponto[] = [];
  for (const inicio of restantes) {
    const grupo = [inicio];
    restantes.delete(inicio);
    for (const p of grupo) {
      for (const q of restantes) {
        if (Math.hypot(p.gx - q.gx, p.gy - q.gy) > 16) continue;
        grupo.push(q);
        restantes.delete(q);
      }
    }
    if (grupo.length > nucleo.length) nucleo = grupo;
  }
  const foco = vila && nucleo.length >= 0.8 * pontos.length ? nucleo : pontos;
  const base = aberturaDaFase({ ...v, inclinacao }, foco, vila);
  if (base === null) return null;
  const xs = foco.map(p => p.gx), zs = foco.map(p => p.gy);
  const oeste = Math.min(...xs), leste = Math.max(...xs);
  const norte = Math.min(...zs), sul = Math.max(...zs);
  const seno = Math.sin(inclinacao * Math.PI / 180);
  // O teto precisa de três células de respiro. Reserva também a faixa do HUD.
  const faixa = v.altura > 860 ? 150 : 119;
  // Em panoramas a fileira de casas ocupa o terço superior e as
  // unidades ficam acima do relógio. Reservar as laterais por altura.
  const panorama = vila && leste - oeste > 1.75 * (sul - norte) && sul - norte >= 6;
  const recuo = panorama ? (v.largura > 1500 ? 320 : 260) : 560;
  const zoom = Math.floor(Math.min(72, (v.largura - recuo) / (leste - oeste + 3),
    (v.altura - faixa - 106) / ((sul - norte + 2) * seno + (vila ? 2.3 : 0.6))));
  // A câmera gira em torno do núcleo. Os lotes, as portas, os estoques
  // e os volumes de sombra continuam na mesma base do mundo.
  if (vila && foco.length >= 4) {
    // Uma vila comprida cabe melhor na diagonal. Reservar a fachada
    // frontal para a rua horizontal e a leitura dos letreiros.
    const comprida = sul - norte > 1.35 * (leste - oeste);
    const azimute = comprida ? -Math.PI * 0.23 : -Math.PI / 9;
    const cam = { ...v, inclinacao, azimute };
    const c = Math.cos(azimute), s = Math.sin(azimute);
    const u = foco.map(p => c * p.gx - s * p.gy);
    const t = foco.map(p => s * p.gx + c * p.gy);
    const u0 = Math.min(...u), u1 = Math.max(...u);
    const t0 = Math.min(...t), t1 = Math.max(...t);
    const escala = Math.floor(Math.min(72, (v.largura - (panorama ? 190 : 290)) / (u1 - u0 + 3),
      (v.altura - faixa - 100) / ((t1 - t0 + 2) * seno + 2.4)));
    if (escala >= PX_POR_CELULA.min && escala >= zoom * 0.84) {
      const centro = noEixoDaVista(cam, (u0 + u1) / 2 - 18 / escala,
        (t0 + t1) / 2 - ((faixa - 100 - (panorama ? v.altura * 0.045 : 0)) / escala + 2.4) / (2 * seno));
      return { gx: centro.x, gy: centro.z, zoom: escala, inclinacao, azimute, recolher: true };
    }
  }
  if (zoom < base.zoom || zoom < PX_POR_CELULA.min) return { ...base, inclinacao, azimute: 0 };
  return {
    gx: (oeste + leste) / 2 - (panorama ? 18 : 46) / zoom,
    gy: (norte + sul) / 2 - ((faixa - 106 - (panorama ? 0.08 * v.altura : 0)) / zoom + (vila ? 2.3 : 0.6)) / (2 * seno),
    zoom, inclinacao, azimute: 0, recolher: true,
  };
}
