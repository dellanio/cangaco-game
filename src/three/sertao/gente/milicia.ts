import type { Modelo } from '../materia/glb';
import { BufferAttribute, type BufferGeometry } from 'three';

// Modelos em repouso. Cada um tem seu próprio bloco de vértices no lote,
// mas conserva a topologia e o esqueleto dos três níveis do miliciano.
export function esculpirMilicia(fonte: BufferGeometry, forte: boolean): BufferGeometry {
  const g = fonte.clone();
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  const ossos = g.getAttribute('aOssos'), dados = g.getAttribute('aDados');
  const faixa = (x: number) => Math.min(1, Math.max(0, x));
  for (let i = 0; i < p.count; i++) {
    const osso = ossos.getX(i), h = p.getY(i);
    if (dados.getW(i) < 0) continue;
    if (dados.getY(i) !== 0 || h < 0.11 || osso === 5 || osso === 8 || osso >= 15) continue;
    const x = p.getX(i), z = p.getZ(i);
    const peito = faixa((h - 0.43) / 0.17) * faixa((0.74 - h) / 0.07);
    const queixo = osso === 2 ? faixa((0.83 - h) / 0.08) : 0;
    const perna = osso >= 9 && osso <= 14;
    const massa = perna ? faixa((h - 0.11) / 0.15) * faixa((0.47 - h) / 0.09)
      : osso >= 3 ? faixa((h - 0.47) / 0.15) : 0;
    // Dois cortes distintos de perfil. O primeiro tem tórax alto e
    // cintura escavada. O segundo projeta o ventre e a mandíbula.
    const cintura = faixa(1 - Math.abs(h - 0.48) / 0.14);
    const nuca = osso === 2 ? faixa((0.96 - h) / 0.12) : 0;
    const panturrilha = perna ? faixa(1 - Math.abs(h - 0.21) / 0.08) : 0;
    const frente = forte ? 0.044 * cintura + 0.022 * queixo : 0.024 * peito - 0.014 * cintura;
    const volume = massa * (forte ? 0.016 : -0.005);
    const sx = 1 + cintura * (forte ? 0.17 : -0.14) + panturrilha * (forte ? 0.09 : -0.03) + peito * (forte ? 0.17 : -0.09) + queixo * (forte ? 0.18 : -0.11);
    const sz = 1 + peito * (forte ? 0.21 : -0.13);
    p.setXYZ(i, x * sx + n.getX(i) * volume, h, z * sz + n.getZ(i) * volume + frente + nuca * (forte ? 0.017 : -0.008));
    const nx = n.getX(i) / sx, ny = n.getY(i), nz = n.getZ(i) / sz;
    const l = Math.hypot(nx, ny, nz) || 1;
    n.setXYZ(i, nx / l, ny / l, nz / l);
  }
  return g;
}

/** Dois alvos de deformação no lote original, com a mesma ordem de
 * vértices em todos os níveis. Sem novos tipos de unidade ou chamadas. */
export function anexarPerfis(lote: BufferGeometry, modelos: ReadonlyMap<string, Modelo>): void {
  const total = lote.getAttribute('position').count;
  const formas = new Float32Array(total * 4);
  const normais = new Int8Array(total * 4);
  let inicio = 0;
  for (const [nome, modelo] of modelos) for (const g of modelo.niveis) {
    const base = g.getAttribute('position');
    if (nome === 'militia') for (const forte of [false, true]) {
      const alvo = esculpirMilicia(g, forte);
      const p = alvo.getAttribute('position'), n = alvo.getAttribute('normal');
      for (let i = 0; i < base.count; i++) {
        const k = (inicio + i) * 4 + (forte ? 2 : 0);
        formas[k] = p.getX(i) - base.getX(i);
        formas[k + 1] = p.getZ(i) - base.getZ(i);
        normais[k] = Math.round(n.getX(i) * 127);
        normais[k + 1] = Math.round(n.getZ(i) * 127);
      }
      alvo.dispose();
    }
    inicio += base.count;
  }
  lote.setAttribute('aPerfil', new BufferAttribute(formas, 4));
  lote.setAttribute('aNormalPerfil', new BufferAttribute(normais, 4, true));
}
