// K-TELA-HUD-GIBAO-ENTALHE — o minimapa do sertao: o terreno sem serrilhado, a mata em pe e as ruas da vila, por baixo da nevoa. So le o estado.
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

export function arteDoMinimapa(): ArteDoMinimapa {
  let mata: { readonly passo: number; readonly tiles: readonly Ponto[] } | null = null;
  return {
    suave: true, tracoDaVista: 2,
    pintar(pincel, e, s) {
      // a mata muda devagar: conta-se de novo a cada cinco segundos de jogo, ou quando a partida troca
      if (mata === null || s.tick < mata.passo || s.tick - mata.passo >= 50) mata = { passo: s.tick, tiles: tilesDoRecurso(s.recursos, 'tree') };
      const em = (x: number, y: number): readonly [number, number] => [e.x0 + x * e.pxPorTile, e.y0 + y * e.pxPorTile];
      // A lavagem cobre só o terreno. Névoa, tropas e vista são desenhadas depois.
      const fase = faseNoTick(s.tick)?.id;
      if (fase) {
        pincel.fillStyle = fase === 'inverno' ? '#357d684a' : fase === 'seca' ? '#dd8b354a'
          : fase === 'transicaoSeca' ? '#bc9a4433' : '#72995338';
        pincel.fillRect(e.x0, e.y0, pincel.canvas.width - 2 * e.x0, pincel.canvas.height - 2 * e.y0);
      }
      // Sobrepor as bordas dos ladrilhos evita frestas no zoom fracionário.
      // O filtro de descoberta continua sendo desenhado por último.
      pincel.fillStyle = '#ffdfa2';
      const trilha = Math.max(1.3, e.pxPorTile + 0.35);
      const recuo = (trilha - e.pxPorTile) * 0.5;
      for (const chave of Object.keys(s.estradas)) {
        const [gx = 0, gy = 0] = chave.split(',').map(Number);
        const [x, y] = em(gx, gy);
        pincel.fillRect(x - recuo, y - recuo, trilha, trilha);
      }
      for (const [cor, sobe, k] of [['#33452c', 0, 1], ['#4c6238', -0.25, 0.68]] as const) {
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
