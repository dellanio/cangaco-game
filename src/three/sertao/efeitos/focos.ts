// Onde uma casa queima: tres pontos do telhado dela, tirados do modelo. O fogo mora em lugar certo e na altura certa, seja
// o telheiro do garimpo ou o quartel, sem numero escrito a mao por predio.
import type { BufferAttribute } from 'three';
import type { Modelo } from '../materia/glb';

export type Foco = readonly [number, number, number];
const QUANTOS = 3;
/** O fogo pega do meio da casa para cima. */
const DO_MEIO = 0.5;
/** Mais perto que isto, dois focos viram uma labareda so. */
const SEPARADOS = 0.22;
/** Abaixo disto e trilho, degrau ou soleira: fogo rente ao chao se le como fogueira, e nao como casa em chamas. */
const RENTE = 0.25;
/** Agua e coisa lisa: nunca pega fogo, nem na falta de outra. */
const LISO = 17;
/** Tabua, tronco, telha (o ripado arde por baixo), palha, pano, couro e ramo. Pedra, barro e agua nao pegam fogo. */
const ARDE = new Set([9, 10, 11, 12, 14, 16, 18]);
/** Menor que isto, em celulas quadradas, e ponta de mastro, corda ou cabo de ferramenta. */
const FACE_MINIMA = 0.012;

/** Centros das faces de cobertura que a camera ve, os mais afastados entre si. Vazio so se o modelo nao tiver nada em pe. */
export function focosDaCasa(m: Modelo): readonly Foco[] {
  const g = m.niveis[Math.min(1, m.niveis.length - 1)]!; const ix = g.index!;
  const [p, n, d, k] = ['position', 'normal', 'aDados', 'aMarca'].map((a) => g.getAttribute(a) as BufferAttribute) as [BufferAttribute, BufferAttribute, BufferAttribute, BufferAttribute];
  const ardem: Foco[] = []; const resto: Foco[] = [];
  for (let t = 0; t < ix.count; t += 3) {
    const [a, b, c] = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)] as const;
    // fora o entulho, o que a obra leva embora, o que anda e a bandeira
    if (d.getY(a) === 0 || d.getZ(a) < 1 || k.getX(a) !== 0 || n.getY(a) < 0.15 || n.getZ(a) < -0.1) continue;
    // a area vista de cima
    const area = Math.abs((p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a)) - (p.getX(c) - p.getX(a)) * (p.getZ(b) - p.getZ(a))) / 2;
    if (area < FACE_MINIMA) continue;
    const materia = Math.round(d.getX(a));
    const y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3;
    if (materia === LISO || y < RENTE) continue;
    (ARDE.has(materia) ? ardem : resto).push([(p.getX(a) + p.getX(b) + p.getX(c)) / 3, y, (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3]);
  }
  const alto = Math.max(0, ...ardem.map((f) => f[1]));
  const focos: Foco[] = [];
  // primeiro o alto da casa; quem quase nao tem o que arder, como o acude, queima o cocho e a comporta; por fim, qualquer parede
  for (const fonte of [ardem.filter((f) => f[1] >= alto * DO_MEIO), ardem, resto]) {
    while (focos.length < QUANTOS) {
      // o primeiro e o mais perto do meio da casa; os outros, o mais longe dos que ja queimam
      const longe = (f: Foco): number => Math.min(...focos.map((o) => Math.hypot(f[0] - o[0], f[2] - o[2])));
      const nota = (f: Foco): number => (focos.length === 0 ? -Math.hypot(f[0], f[2]) : longe(f));
      const melhor = fonte.reduce<Foco | null>((m0, f) => (m0 === null || nota(f) > nota(m0) ? f : m0), null);
      if (melhor === null || (focos.length > 0 && longe(melhor) < SEPARADOS)) break;
      focos.push(melhor);
    }
  }
  return focos;
}
