/**
 * MIG-THREE-SALA-EM-REDE — a sala por link na pagina 3D: o convite volta para a propria pagina (e nao para o `/` do 2D),
 * e a tela de cada jogador abre na vila do lado DELE. Os dois navegadores juntos sao o roteiro
 * `40-verificacao/claude-igreja/multiplayer-3d.cjs`.
 */
import { describe, expect, it } from 'vitest';
import { conviteNaBusca, enderecosDaSala, enderecoDoServidor } from '../src/sala-na-url';
import { gameData } from '../src/sim/data';
import { ehDescoberto } from '../src/sim/nevoa';
import { centroInicialDaTela } from '../src/three/centro-inicial';
import { centroDaVilaInicial } from '../src/render/mapa';
import { doisHumanos, LADO_A, LADO_B, prediosDe } from './helpers/dois-humanos';

describe('MIG-THREE-SALA-EM-REDE — o convite', () => {
  const pagina = { origin: 'https://jogo.exemplo.com', pathname: '/three.html', search: '?sala=nova' };

  it('o convite, o menu e a outra sala ficam na pagina 3D', () => {
    const e = enderecosDaSala(pagina);
    expect(e.convite('ABCD')).toBe('https://jogo.exemplo.com/three.html?entrar=ABCD');
    expect(e.menu).toBe('/three.html?menu');
    expect(e.novaSala).toBe('/three.html?sala=nova');
  });

  it('quem abre o convite cai no saguao daquela sala; busca sem codigo valido nao e convite', () => {
    const busca = new URL(enderecosDaSala(pagina).convite('ABCD')).search;
    expect(conviteNaBusca(busca)).toBe('ABCD');
    expect(conviteNaBusca('?entrar=abcd')).toBe('ABCD');
    for (const ruim of ['', '?menu', '?entrar=', '?entrar=ABC', '?entrar=ABCDE', '?entrar=AB-D']) expect(conviteNaBusca(ruim)).toBeNull();
  });

  it('o ?servidor= de quem convida acompanha o link: o convidado liga no mesmo servidor de salas', () => {
    const convite = new URL(enderecosDaSala({ ...pagina, search: '?sala=nova&servidor=127.0.0.1:9000' }).convite('ABCD'));
    expect(conviteNaBusca(convite.search)).toBe('ABCD');
    expect(enderecoDoServidor({ protocol: 'http:', host: 'localhost:5420', search: convite.search })).toBe('ws://127.0.0.1:9000/ws');
  });
});

describe('MIG-THREE-SALA-EM-REDE — onde a tela abre', () => {
  it('em rede, cada lado abre na propria vila, em tile que ele ja descobriu', () => {
    const s = doisHumanos();
    for (const lado of [LADO_A, LADO_B]) {
      const c = centroInicialDaTela(s, gameData, lado, true);
      expect(ehDescoberto(s, lado, Math.round(c.gx), Math.round(c.gy)), `lado ${lado}`).toBe(true);
      const distancias = prediosDe(s, lado).map((id) => Math.hypot(s.predios.porId[id]!.gx - c.gx, s.predios.porId[id]!.gy - c.gy));
      expect(Math.min(...distancias), `lado ${lado}`).toBeLessThan(12);
    }
    const b = centroInicialDaTela(s, gameData, LADO_B, true);
    expect(ehDescoberto(s, LADO_A, Math.round(b.gx), Math.round(b.gy))).toBe(false);
  });

  it('no solo, a abertura nao muda', () => {
    expect(centroInicialDaTela(doisHumanos(), gameData, LADO_A, false)).toEqual({ gx: centroDaVilaInicial.gx, gy: centroDaVilaInicial.gy });
  });
});
