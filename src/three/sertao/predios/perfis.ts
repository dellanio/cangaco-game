import type { Modelo, Parte } from '../materia/glb';

// Altura de transição, ganho da parede e inclinação relativa da cobertura.
// O embasamento, os degraus e o estoque no terreiro não mudam de cota.
export const perfis: Record<string, readonly [number, number, number]> = {
  barracks: [1.15, 1.57, 1.18], watchtower: [2.6, 1.05, 0.92],
  inn: [1.65, 1.36, 0.86], storehouse: [1.74, 1.42, 0.94],
  schoolhouse: [1.68, 1.22, 0.8], town_hall: [1.42, 1.31, 1.06],
  marketplace: [1.18, 1.22, 0.78], church: [1.45, 1.26, 1.13],
  bakery: [1.21, 1.27, 0.91], stables: [1.13, 1.17, 0.77],
  woodcutters: [1.02, 1.13, 1.19], sawmill: [1.25, 1.22, 0.88],
  quarry: [0.96, 1.19, 0.92], coal_mine: [1.12, 1.23, 0.91],
  gold_mine: [0.89, 1.32, 1.09], iron_mine: [1.12, 1.29, 1.05],
  farm: [1.18, 1.12, 0.85], mill: [1.85, 1.09, 1.03],
  butchers: [1.18, 1.22, 0.94], swine_farm: [1.05, 1.11, 0.87],
  fishermans: [1.2, 1.16, 1.12], wineyard: [1.24, 1.17, 1.07],
  tannery: [1.18, 1.21, 0.84], metallurgists: [1.24, 1.19, 1.12],
  iron_smithy: [1.18, 1.21, 1.08], armor_smithy: [1.28, 1.28, 1.04],
  armory_workshop: [1.25, 1.25, 0.92], weapon_smithy: [1.02, 1.32, 1.09],
  weapons_workshop: [1.25, 1.22, 1.02], reservoir: [0.96, 1.06, 0.98],
};

/** Executar uma vez ao carregar. As malhas pertencem ao acervo recém-decodificado. */
export function modelarPredio(m: Modelo): Modelo {
  const perfil = perfis[m.id];
  if (!perfil) return m;
  const [linha, parede, teto] = perfil;
  const base = 0.26;
  const subir = (y: number) => y <= base ? y : base + (Math.min(y, linha) - base) * parede + Math.max(0, y - linha) * teto;
  // Pivôs no espaço do Blender (Z para cima). Malha e âncoras já usam Y.
  const partes: Record<string, Parte> = {};
  const deslocamentos = new Map<number, number>();
  for (const [id, parte] of Object.entries(m.partes)) {
    const [x, y, z] = parte.pivo;
    partes[id] = { ...parte, pivo: [x, y, subir(z)] };
    deslocamentos.set(Number(id), subir(z) - z);
  }
  for (const g of m.niveis) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal');
    const marca = g.getAttribute('aMarca'), dados = g.getAttribute('aDados');
    const uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      if (dados.getY(i) === 0) continue; // entulho
      const y = p.getY(i);
      // Frente da tabuleta da Bodega e suas talhas. A fração identifica
      // a inscrição no shader, sem ocupar outra camada de textura.
      if (m.id === 'inn' && dados.getX(i) === 9 && dados.getY(i) > 0.94 &&
          Math.abs(p.getX(i)) < 0.76 && p.getZ(i) > 0.96 && y > 0.91 && y < 1.27) {
        dados.setX(i, 9.25);
        uv.setXY(i, (p.getX(i) + 0.73) / 1.46, (y - 0.94) / 0.30);
      }
      const delta = deslocamentos.get(marca.getX(i));
      if (delta !== undefined) {
        p.setY(i, y + delta);
        continue;
      }
      if (y <= base) continue;
      // As quatro guaritas sobem acima das ameias. O ganho começa
      // acima do adarve, sem deslocar o arco nem o terreiro.
      const guarita = m.id === 'barracks' && Math.abs(p.getX(i)) > 1.12 &&
        (p.getZ(i) > 0.65 || p.getZ(i) < -1.08);
      const ganho = guarita ? Math.min(0.32, Math.max(0, y - 1.08) * 0.72) : 0;
      p.setY(i, subir(y) + ganho);
      const nx = n.getX(i), ny = n.getY(i) / ((y > linha ? teto : parede) + (ganho > 0 && ganho < 0.32 ? 0.72 : 0)), nz = n.getZ(i);
      const tamanho = Math.hypot(nx, ny, nz) || 1;
      n.setXYZ(i, nx / tamanho, ny / tamanho, nz / tamanho);
    }
  }
  const ancoras = Object.fromEntries(Object.entries(m.ancoras).map(([k, a]) => [k, { ...a, y: subir(a.y) }]));
  return { ...m, partes, ancoras };
}
