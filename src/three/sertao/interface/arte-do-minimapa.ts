// K-TELA-HUD-GIBAO-ENTALHE — o minimapa do sertao: o terreno sem serrilhado, a mata em pe e as ruas da vila, por baixo da nevoa. So le o estado.
import type { TerrenoDeRender } from '../../../tela/mapa';
import { criarRelevo, ALCANCE_DA_AGUA, ALCANCE_DA_SERRA } from '../mundo/relevo';
import { faseNoTick } from '../../../sim/clima';
import type { ArteDoMinimapa } from '../../../ui/minimapa';

export interface Ponto { readonly x: number; readonly y: number }

/** Os tiles de um tipo de recurso, em ordem fixa. A chave do estado e "x,y". Pura. */
export function tilesDoRecurso(recursos: Readonly<Record<string, { readonly tipo: string } | undefined>>, tipo: string): Ponto[] {
  const lista: Ponto[] = [];
  for (const [chave, r] of Object.entries(recursos)) {
    if (r?.tipo !== tipo) continue;
    const [x, y] = chave.split(',').map(Number);
    if (x !== undefined && y !== undefined) lista.push({ x, y });
  }
  return lista;
}

/** O tamanho da copa em tiles e o desvio dela: varia com o lugar, sempre igual para o mesmo tile. Pura. */
export function copa(p: Ponto): { readonly raio: number; readonly dx: number; readonly dy: number } {
  const h = Math.imul(p.x * 374761393 + p.y * 668265263, 1274126177) >>> 0;
  return { raio: 0.75 + (h % 97) / 97 * 0.55, dx: ((h >>> 8) % 61) / 61 - 0.5, dy: ((h >>> 16) % 61) / 61 - 0.5 };
}

function trilho(estradas: object, x: number, y: number): boolean {
  return Object.prototype.hasOwnProperty.call(estradas, x + ',' + y);
}

/** Miniatura da geografia de origem. Nunca usa o relevo aplainado por
 * construções, pois um terraço poderia revelar uma obra do outro lado. */
export function sombrearMapa(t: TerrenoDeRender, mapa: string, pixels: Uint8ClampedArray): void {
  const altura = criarRelevo(mapa);
  const agua = t.tipos.indexOf('agua');
  const vizinho = (i: number, x: number, y: number) =>
    (x > 0 && t.codigos[i - 1] !== t.codigos[i]) ||
    (x + 1 < t.largura && t.codigos[i + 1] !== t.codigos[i]) ||
    (y > 0 && t.codigos[i - t.largura] !== t.codigos[i]) ||
    (y + 1 < t.altura && t.codigos[i + t.largura] !== t.codigos[i]);
  for (let i = 0; i < t.codigos.length; i++) {
    const x = i % t.largura, y = Math.floor(i / t.largura);
    const h = altura(x, y, ALCANCE_DA_AGUA, ALCANCE_DA_SERRA);
    const sul = altura(x, y + 2, ALCANCE_DA_AGUA, ALCANCE_DA_SERRA);
    const luz = 0.86 + 0.26 * h + 1.45 * (h - sul) + (copa({ x, y }).raio - 1) * 0.32;
    const beira = vizinho(i, x, y);
    if (t.codigos[i] === agua) {
      pixels.set(beira ? [82, 155, 155] : [38 * luz, 107 * luz, 130 * luz], i * 4);
    } else {
      for (let c = 0; c < 3; c++) pixels[i * 4 + c] = pixels[i * 4 + c]! * luz * (beira ? 1.21 : 1);
    }
  }
}

export function arteDoMinimapa(t: TerrenoDeRender, mapa: string): ArteDoMinimapa {
  let mata: { readonly passo: number; readonly tiles: readonly Ponto[] } | null = null;
  return {
    suave: true, tracoDaVista: 2,
    colorir: pixels => sombrearMapa(t, mapa, pixels),
    pintar(pincel, e, s) {
      // a mata muda devagar: conta-se de novo a cada cinco segundos de jogo, ou quando a partida troca
      if (mata === null || s.tick < mata.passo || s.tick - mata.passo >= 50) mata = { passo: s.tick, tiles: tilesDoRecurso(s.recursos, 'tree') };
      const em = (x: number, y: number): readonly [number, number] => [e.x0 + x * e.pxPorTile, e.y0 + y * e.pxPorTile];
      // A lavagem cobre só o terreno. Névoa, tropas e vista são desenhadas depois.
      const fase = faseNoTick(s.tick)?.id;
      if (fase) {
        pincel.fillStyle = fase === 'inverno' ? '#357d684a' : fase === 'seca' ? '#dd8b352b'
          : fase === 'transicaoSeca' ? '#bc9a4433' : '#72995338';
        pincel.fillRect(e.x0, e.y0, pincel.canvas.width - 2 * e.x0, pincel.canvas.height - 2 * e.y0);
      }
      // Traçar uma vez cada ligação entre centros, antes da névoa.
      // A orla de terra separa a estrada clara do sertão na seca.
      const passo = e.pxPorTile;
      pincel.save();
      pincel.beginPath();
      pincel.lineCap = 'round';
      for (const chave of Object.keys(s.estradas)) {
        const [gx = 0, gy = 0] = chave.split(',').map(Number);
        const [x, y] = em(gx + 0.5, gy + 0.5);
        pincel.moveTo(x, y);
        pincel.lineTo(x + (trilho(s.estradas, gx + 1, gy) ? passo : 0.01), y);
        if (trilho(s.estradas, gx, gy + 1)) {
          pincel.moveTo(x, y);
          pincel.lineTo(x, y + passo);
        }
      }
      pincel.lineWidth = Math.max(1.7, passo) + 1.7;
      pincel.strokeStyle = '#60391e';
      pincel.stroke();
      pincel.lineWidth -= 1.7;
      pincel.strokeStyle = '#ffe6a2';
      pincel.stroke();
      pincel.restore();
      for (const [cor, sobe, k] of [['#302619', 0.46, 1.12], ['#344427', 0, 1], ['#778344', -0.38, 0.67]] as const) {
        pincel.fillStyle = cor;
        pincel.beginPath();
        for (const t of mata.tiles) {
          const c = copa(t); const [x, y] = em(t.x + 0.5 + c.dx, t.y + 0.5 + c.dy + sobe); const r = c.raio * k * e.pxPorTile;
          pincel.moveTo(x + r, y); pincel.arc(x, y, r, 0, Math.PI * 2);
        }
        pincel.fill();
      }
    },
  };
}
