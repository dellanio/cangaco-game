// Marcas de lugar enquanto o catalogo nao fecha: uma caixa por unidade e por predio SEM modelo. Some no fim de B6; o
// diagnostico conta o que ainda passa por aqui, e a entrega exige zero.
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshLambertMaterial } from 'three';
import type { Scene } from 'three';
import { gameData } from '../../sim/data';
import { caixaDoPredio } from '../../sim/footprint';
import { posicaoDaUnidade } from '../../sim/selectors';
import { corDoBando } from './cores';
import type { Mundo } from './mundo/mundo';
import type { Camada } from './nucleo/camada';

const TETO = 1200;

export interface Provisorio extends Camada { readonly quantos: number }

export function criarProvisorio(cena: Scene, mundo: Mundo): Provisorio {
  const caixa = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const material = new MeshLambertMaterial();
  const lote = new InstancedMesh(caixa, material, TETO);
  lote.frustumCulled = false;
  lote.count = 0;
  cena.add(lote);
  const m = new Matrix4();
  const cor = new Color();
  const por = (x: number, z: number, largo: number, alto: number, fundo: number, lado: number): void => {
    if (lote.count >= TETO) return;
    lote.setMatrixAt(lote.count, m.makeScale(largo, alto, fundo).setPosition(x, mundo.alturas.em(x, z), z));
    lote.setColorAt(lote.count, cor.copy(corDoBando(lado)));
    lote.count += 1;
  };
  return {
    get quantos() { return lote.count; },
    sincronizar(_antes, agora, visao) {
      lote.count = 0;
      for (const id of agora.predios.ordem) {
        const p = agora.predios.porId[id];
        const c = p === undefined ? null : caixaDoPredio(p, gameData);
        if (p === undefined || c === null || !visao.predio(id) || !mundo.predios.semModelo.has(p.tipo)) continue;
        por((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, c.x1 - c.x0 - 0.1, p.estado === 'completo' ? 1.4 : 0.3, c.y1 - c.y0 - 0.1, p.lado);
      }
      for (const id of agora.unidades.ordem) {
        const u = agora.unidades.porId[id];
        if (u === undefined || !visao.unidade(id) || !mundo.gente.semModelo.has(u.tipo)) continue;
        const q = posicaoDaUnidade(agora, u);
        por(q.gx + 0.5, q.gy + 0.5, 0.35, 0.9, 0.35, u.lado);
      }
      lote.instanceMatrix.needsUpdate = true;
      if (lote.instanceColor) lote.instanceColor.needsUpdate = true;
    },
    desenhar() { /* parado entre os passos */ },
    reiniciar() { lote.count = 0; },
    descartar() { lote.removeFromParent(); lote.dispose(); caixa.dispose(); material.dispose(); },
  };
}
