// O desenho so mostra o que o lado local ve: dois estados iguais no que se conhece e diferentes no que esta oculto dao a
// mesma tela, numero por numero, tambem depois de carregar e de trocar de lado.
import { describe, expect, it } from 'vitest';
import type { GameState, PredioCompleto, Unidade } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { criarRecorte, naVila } from '../../src/three/sertao/recorte';
import { abrirTela, resumoDaTela } from './apoio';
import type { Tela } from './apoio';

const inicial = criarRecorte(7);
const inimigos = inicial.unidades.ordem.map((id) => inicial.unidades.porId[id]!).filter((u) => u.lado === 1);
const nossos = inicial.unidades.ordem.map((id) => inicial.unidades.porId[id]!).filter((u) => u.lado === 0);
const meio = { x: naVila(36, 34).gx, z: naVila(36, 34).gy };
/** O lugar da casa oculta, longe da vila. */
const longe = naVila(60, 40);

const levar = (s: GameState, dx: number, dy: number): GameState => {
  const porId: Record<string, Unidade> = { ...s.unidades.porId };
  for (const u of inimigos) porId[u.id] = { ...u, gx: u.gx + dx, gy: u.gy + dy };
  return { ...s, unidades: { ...s.unidades, porId } };
};
/** Uma casa inimiga pronta, com rua na porta, no canto dado. */
const comCasa = (s: GameState, gx: number, gy: number): GameState => {
  const molde = s.predios.ordem.map((id) => s.predios.porId[id]!).find((p) => p.tipo === 'bakery') as PredioCompleto;
  const casa: PredioCompleto = { ...molde, id: 'oculta', lado: 1, gx, gy, ocupante: null };
  const estradas = { ...s.estradas };
  for (let i = -3; i < 6; i += 1) estradas[`${String(gx + i)},${String(gy + 3)}`] = true;
  return { ...s, estradas, predios: { porId: { ...s.predios.porId, oculta: casa }, ordem: [...s.predios.ordem, 'oculta'] } };
};
const ver = (s: GameState, lado = 0, t: Tela = abrirTela(lado, meio.x, meio.z)): Record<string, string> => { t.passo(s); t.quadro({ tropa: nossos.map((u) => u.id) }); return resumoDaTela(t); };

describe('K-ARTE-PILOTO-RECORTE o sigilo do desenho', () => {
  const oculto = levar(inicial, 0, 0);
  it('os dois estados do teste sao de fato ocultos para o lado 0', () => {
    const t = abrirTela(0, meio.x, meio.z);
    t.passo(comCasa(levar(inicial, -4, 0), longe.gx, longe.gy));
    for (const u of inimigos) expect(t.visao.unidade(u.id), u.id).toBe(false);
    expect(t.visao.predio('oculta')).toBe(false);
    expect(t.visao.conheco(longe.gx + 1, longe.gy + 1)).toBe(false);
  });

  it('tropa, casa e rua ocultas nao mudam um numero da tela', () => {
    const base = ver(oculto);
    expect(ver(levar(inicial, -4, 0))).toEqual(base);
    expect(ver(comCasa(levar(inicial, 3, -1), longe.gx, longe.gy))).toEqual(base);
  });

  it('a rua que o outro lado abre onde ja se passou so aparece quando alguem torna a ver', () => {
    // descoberto inteiro, mas sem olho nosso perto da casa
    const conhecido: GameState = { ...inicial, descoberto: { ...inicial.descoberto, 0: inicial.descoberto!['0']!.map(() => -1) } };
    const t = abrirTela(0, meio.x, meio.z);
    const antes = ver(conhecido, 0, t);
    const comRua = comCasa(conhecido, longe.gx, longe.gy);
    expect(ver(comRua, 0, t)['chao']).toBe(antes['chao']);
    const espia: GameState = { ...comRua, unidades: { ...comRua.unidades, porId: { ...comRua.unidades.porId, [nossos[0]!.id]: { ...nossos[0]!, gx: longe.gx + 1, gy: longe.gy + 5 } } } };
    expect(ver(espia, 0, t)['chao']).not.toBe(antes['chao']);
  });

  it('o mesmo inimigo a vista muda a tela: a comparacao enxerga', () => {
    expect(ver(levar(inicial, naVila(36, 42).gx - inimigos[0]!.gx, naVila(36, 42).gy - inimigos[0]!.gy))).not.toEqual(ver(oculto));
  });

  it('reiniciar e trocar de lado nao deixam rastro da partida anterior', () => {
    const t = abrirTela(0, meio.x, meio.z);
    let s = inicial;
    for (let i = 0; i < 40; i += 1) { s = step(s, []); t.passo(s); t.quadro(); }
    t.visao.reiniciar(); t.mundo.reiniciar();
    const limpa = abrirTela(0, meio.x, meio.z);
    limpa.passo(inicial); limpa.quadro();
    t.passo(inicial); t.quadro();
    expect(resumoDaTela(t)).toEqual(resumoDaTela(limpa));
  });
});
