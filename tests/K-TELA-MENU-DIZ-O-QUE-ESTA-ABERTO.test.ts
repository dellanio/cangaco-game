// K-TELA-MENU-DIZ-O-QUE-ESTA-ABERTO — o botao aceso e o do quadro que esta na mesa. A mesa recolhida confere-se no roteiro dela.
import { describe, expect, it } from 'vitest';
import { ABAS, abaAcesa, corpoDaAba } from '../src/ui/barra';

describe('K-TELA-MENU-DIZ-O-QUE-ESTA-ABERTO', () => {
  it('casa ou tropa na mesa apagam os quatro', () => {
    expect(abaAcesa(corpoDaAba('construir', true))).toBeNull();
    expect(abaAcesa(corpoDaAba('construir', false, true))).toBeNull();
  });
  it('sem escolha, acende o botao do quadro aberto, e so ele', () => {
    for (const aba of ABAS) expect(abaAcesa(corpoDaAba(aba, false))).toBe(aba);
    // as outras tres cobrem a escolha
    for (const aba of ABAS.filter((a) => a !== 'construir')) expect(abaAcesa(corpoDaAba(aba, true, true))).toBe(aba);
  });
});
