// Um retalho de textura: manda para a placa so o retangulo que mudou. Uma rua nova nao pode custar o mapa inteiro.
import type { DataTexture } from 'three';

/** O Three conta os retalhos sempre de quatro em quatro numeros por ponto, tenha a textura os canais que tiver (`updateTexture`, em
 *  WebGLTextures.js). Contar pelos canais de verdade manda o retalho para o lugar errado, sem erro nenhum. */
const DO_THREE = 4;

export class Retalhos {
  /** Enquanto a textura inteira espera para subir, os retalhos nao contam: ela ja leva tudo. */
  private inteira = true;
  constructor(private readonly textura: DataTexture) {
    textura.onUpdate = () => { this.inteira = false; };
    textura.needsUpdate = true;
  }
  tudo(): void { this.inteira = true; this.textura.clearUpdateRanges(); this.textura.needsUpdate = true; }
  /** O retangulo [x0, x1) por [y0, y1), em pontos da textura. */
  subir(x0: number, y0: number, x1: number, y1: number): void {
    if (x1 <= x0 || y1 <= y0) return;
    const w = this.textura.image.width;
    if (!this.inteira) for (let y = y0; y < y1; y += 1) this.textura.addUpdateRange((y * w + x0) * DO_THREE, (x1 - x0) * DO_THREE);
    this.textura.needsUpdate = true;
  }
  /** Quanto espera para subir agora, em pontos. Para teste. */
  get pendente(): number { return this.inteira ? this.textura.image.width * this.textura.image.height : this.textura.updateRanges.reduce((s, r) => s + r.count / DO_THREE, 0); }
}

export interface Retangulo { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number }
const chaveDe = (l: Retangulo): string => `${l.x0},${l.z0},${l.x1},${l.z1}`;

/** Os lotes que entraram ou sairam entre duas listas. */
export function lotesQueMudaram(antes: readonly Retangulo[], agora: readonly Retangulo[]): Retangulo[] {
  const a = new Set(antes.map(chaveDe)); const b = new Set(agora.map(chaveDe));
  return [...antes.filter((l) => !b.has(chaveDe(l))), ...agora.filter((l) => !a.has(chaveDe(l)))];
}
