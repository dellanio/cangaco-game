// Uma luz so, de cima e levemente do sul, com a sombra presa a malha de texels para nao tremer quando a camera anda.
import { Color, DirectionalLight, HemisphereLight, Vector3 } from 'three';
import type { Scene } from 'three';
import type { Vista } from '../visao/camera';
import { retanguloVisto } from '../visao/camera';

/** Altura do sol sobre o horizonte, em graus: a sombra no chao tem 0,64 da altura de quem a faz. */
export const ALTURA_DO_SOL = 57.5;
/** Quanto da sombra a pancada de chuva apaga: a luz coada vem de todo lado. */
const SOMBRA_COADA = 0.82;
const LONGE = 60;
const SOL = 4.34;
const CEU = 1.14;
/** A cor do sol aberto e a da luz coada pela nuvem: a pancada escurece e esfria, e nao so apaga. */
const SOL_ABERTO = new Color('#ffebc8');
const SOL_COADO = new Color('#cfdbe9');
const CHAO_ABERTO = new Color('#b78a60');
const CHAO_COADO = new Color('#8a857e');

export interface Luz { enquadrar(v: Vista): void; /** Ceu fechado: o sol abranda e o azul de cima sobe. */ clima(chuva: number): void; sombra(ligada: boolean, lado: number): void; descartar(): void }

export function criarLuz(cena: Scene): Luz {
  const sol = new DirectionalLight(SOL_ABERTO, SOL);
  const ceu = new HemisphereLight('#a9d2ff', CHAO_ABERTO, CEU);
  const a = (ALTURA_DO_SOL * Math.PI) / 180;
  const rumo = new Vector3(0, Math.sin(a), Math.cos(a));
  // o norte da sombra na tela da luz
  const cima = new Vector3(0, Math.cos(a), -Math.sin(a));
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.00028;
  sol.shadow.normalBias = 0.012;
  sol.shadow.radius = 1.12;
  sol.shadow.camera.up.set(0, 0, -1);
  cena.add(sol, sol.target, ceu);
  const centro = new Vector3();
  let antes = '';
  return {
    enquadrar(v) {
      const r = retanguloVisto(v);
      // a altura das coisas empurra o que aparece por baixo da tela: uma folga ao sul
      const meioX = (r.x1 - r.x0) / 2 + 2;
      const fundo = (r.z1 - r.z0 + 6) * Math.sin(a) + 5 * Math.cos(a);
      const meioY = fundo / 2 + 1;
      // o tamanho anda em degraus: senao cada entalhe do zoom mudaria o texel e a sombra pularia
      const degrau = (x: number): number => 2 ** (Math.ceil(Math.log2(x) * 4) / 4);
      const mx = degrau(meioX); const my = degrau(meioY);
      const chave = `${v.x.toFixed(3)},${v.z.toFixed(3)},${mx},${my}`;
      if (chave === antes) return;
      antes = chave;
      const tx = (2 * mx) / sol.shadow.mapSize.x; const ty = (2 * my) / sol.shadow.mapSize.y;
      centro.set(Math.round(v.x / tx) * tx, 0, v.z);
      const k = centro.dot(cima);
      centro.addScaledVector(cima, Math.round(k / ty) * ty - k);
      const c = sol.shadow.camera;
      c.left = -mx; c.right = mx; c.top = my; c.bottom = -my; c.near = 1; c.far = LONGE * 2;
      c.updateProjectionMatrix();
      sol.target.position.copy(centro);
      sol.position.copy(centro).addScaledVector(rumo, LONGE);
      sol.updateMatrixWorld();
      sol.target.updateMatrixWorld();
    },
    clima(chuva) {
      sol.shadow.intensity = 1 - SOMBRA_COADA * chuva;
      sol.intensity = SOL * (1 - 0.38 * chuva); ceu.intensity = CEU * (1 + 0.36 * chuva);
      sol.color.lerpColors(SOL_ABERTO, SOL_COADO, chuva); ceu.groundColor.lerpColors(CHAO_ABERTO, CHAO_COADO, chuva);
    },
    sombra(ligada, lado) {
      sol.castShadow = ligada;
      if (sol.shadow.mapSize.x !== lado) { sol.shadow.mapSize.set(lado, lado); sol.shadow.map?.dispose(); sol.shadow.map = null; antes = ''; }
    },
    descartar() { sol.shadow.map?.dispose(); sol.dispose(); ceu.dispose(); for (const o of [sol, sol.target, ceu]) o.removeFromParent(); },
  };
}
