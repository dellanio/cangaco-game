/** K-TELA-TELAS-E-TECLADO — a ajuda chama a tecla pelo que esta impresso nela. Aceite no BUILD_PLAN.md (Fase K, bloco B8). */
import { describe, expect, it } from 'vitest';
import { ATALHOS, nomeDasTeclas } from '../src/input/atalhos';

describe('K-TELA-TELAS-E-TECLADO — o nome das teclas', () => {
  it('a camera junta as setas e o WASD; o resto se le como no teclado', () => {
    const de = (id: string): string => nomeDasTeclas(ATALHOS.find((a) => a.id === id)!.teclas);
    expect(de('camera-mover')).toBe('↑ ↓ ← → ou W A S D');
    expect(de('camera-arrastar')).toBe('Espaço');
    expect(de('ajuda')).toBe('H ou F1');
  });
  it('nenhuma tecla aparece com o nome que o navegador da a ela', () => {
    for (const a of ATALHOS) expect(nomeDasTeclas(a.teclas), a.id).not.toMatch(/Arrow|Escape|Espaco|\s{2}|^\s|\s$/);
  });
});
