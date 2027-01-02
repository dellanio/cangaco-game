import type { PontoDaTela } from './camera';

/** Deslocamento em relação ao centro original, nunca ao quadro anterior. */
export function afastarMesa(p: PontoDaTela, centro: number, largura: number, topo: number, tela: number): number {
  const folga = 36, metade = largura / 2;
  if (p.y < topo - folga || Math.abs(p.x - centro) >= metade + folga) return 0;
  const direita = p.x + folga + metade;
  const esquerda = p.x - folga - metade;
  if (p.x <= centro && direita + metade <= tela - 160) return direita - centro;
  if (esquerda - metade >= 210) return esquerda - centro;
  if (direita + metade <= tela - 160) return direita - centro;
  return 0;
}
