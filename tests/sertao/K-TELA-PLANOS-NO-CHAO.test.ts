// O pedido do jogador fica a vista ate ser feito, e o "nao" da regra aparece no lugar pedido, com o motivo.
import { describe, expect, it } from 'vitest';
import temaSertao from '../../data/theme-sertao.json';
import type { Command } from '../../src/sim/commands';
import { chaveDeTile } from '../../src/sim/estradas';
import type { GameState } from '../../src/sim/state';
import { comDonoDoTile } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { textoDaRecusaNoChao } from '../../src/three/sertao/interface/etiqueta';
import { criarVisaoLocal } from '../../src/three/sertao/ponte/visao-local';
import type { VisaoLocal } from '../../src/three/sertao/ponte/visao-local';
import { criarRecorte, naVila } from '../../src/three/sertao/recorte';
import { planosNoChao } from '../../src/three/sertao/sinais/planos';
import { criarPedidos } from '../../src/three/sertao/sinais/previa';
import { abrirTela } from './apoio';

const s0 = step(criarRecorte(7), []);
const ver = (s: GameState, lado = 0): VisaoLocal => { const v = criarVisaoLocal(lado); v.sincronizar(s); return v; };
const trecho = [35, 36, 37].map((gy) => naVila(33, gy));
const rua: Command = { type: 'PlaceRoad', tiles: trecho };

describe('K-TELA-PLANOS-NO-CHAO', () => {
  it('a rua pedida e marcada no passo seguinte, com o risco so nas beiras de fora', () => {
    expect(planosNoChao(s0, ver(s0))).toEqual([]);
    const s = step(s0, [rua]);
    const planos = planosNoChao(s, ver(s)).filter((p) => p.tipo === 'rua');
    expect(planos.map((p) => `${String(p.gx)},${String(p.gz)}`).sort()).toEqual(trecho.map(chaveDeTile).sort());
    const de = (gy: number): number => planos.find((p) => p.gz === naVila(33, gy).gy)!.beiras;
    // ao norte da primeira ja passa a rua feita; leste e oeste sao beira nas tres; o sul so na ultima
    expect([de(35), de(36), de(37)]).toEqual([2 + 8, 2 + 8, 2 + 4 + 8]);
  });

  it('a marca acompanha a obra da rua e sai quando a rua fica pronta', () => {
    let s = step(s0, [rua]);
    const jeitos = new Set<number>();
    let passos = 0;
    for (; passos < 1500; passos += 1) {
      s = step(s, []);
      const p = planosNoChao(s, ver(s));
      for (const x of p) jeitos.add(x.jeito);
      if (p.length === 0) break;
    }
    expect(passos).toBeLessThan(1500);
    for (const t of trecho) expect(s.estradas[chaveDeTile(t)], chaveDeTile(t)).toBe(true);
    // marcada, com a pedra no lugar e com o obreiro batendo: tres leituras diferentes
    expect(jeitos.size).toBeGreaterThanOrEqual(3);
  });

  it('a roca marcada diz a cultura pela forma do sulco', () => {
    const onde = [naVila(25, 38), naVila(26, 38)];
    const milho = step(s0, [{ type: 'PlowField', recurso: 'corn', tiles: [onde[0]!] }, { type: 'PlowField', recurso: 'grapes', tiles: [onde[1]!] }]);
    const planos = planosNoChao(milho, ver(milho)).filter((p) => p.tipo === 'roca');
    expect(planos.map((p) => p.jeito).sort()).toEqual([0, 1]);
    // culturas vizinhas nao se emendam: cada uma tem a sua beira inteira
    expect(planos.map((p) => p.beiras)).toEqual([15, 15]);
  });

  it('a marcacao de outro bando nao aparece nem quando o chao dela esta a vista; a do aliado aparece', () => {
    const s = step(s0, [rua]);
    const alheia = comDonoDoTile(s, trecho.map(chaveDeTile), 1);
    expect(planosNoChao(alheia, ver(alheia))).toEqual([]);
    const aliada: GameState = { ...alheia, times: { 0: 0, 1: 0 } };
    expect(planosNoChao(aliada, ver(aliada))).toHaveLength(3);
    const separada: GameState = { ...aliada, nevoaSeparada: true };
    expect(planosNoChao(separada, ver(separada))).toEqual([]);
  });

  it('a tela desenha uma marca por celula pedida e limpa ao trocar de partida', () => {
    const t = abrirTela(0, naVila(33, 36).gx, naVila(33, 36).gy);
    t.passo(s0); t.quadro();
    expect(t.mundo.planos.quantos).toBe(0);
    t.passo(step(s0, [rua])); t.quadro();
    expect(t.mundo.planos.quantos).toBe(3);
    t.visao.reiniciar(); t.mundo.reiniciar();
    t.passo(s0); t.quadro();
    expect(t.mundo.planos.quantos).toBe(0);
  });

  it('a recusa da regra volta no lugar do pedido, com o motivo escrito', () => {
    const pedidos = criarPedidos();
    const naRoca: Command = { type: 'PlaceBlueprint', buildingId: 'bakery', ...naVila(25, 35) };
    pedidos.pedir(naRoca, s0.tick);
    expect(pedidos.ouvir(s0, ver(s0))).toBeNull();
    const s = step(s0, [naRoca]);
    const r = pedidos.ouvir(s, ver(s));
    expect(r).toEqual({ lote: { ...naVila(25, 35), largo: 3, fundo: 3 }, motivo: 'roca' });
    expect(textoDaRecusaNoChao(r!)).toBe(temaSertao.plantaFantasma.recusas.roca);
    // a mesma resposta nao volta duas vezes
    expect(pedidos.ouvir(s, ver(s))).toBeNull();
  });

  it('a recusa que nao e desta mao nao aparece aqui', () => {
    const s = step(s0, [{ type: 'PlaceBlueprint', buildingId: 'bakery', ...naVila(25, 35) }]);
    expect(s.events.some((e) => e.type === 'command-rejected')).toBe(true);
    expect(criarPedidos().ouvir(s, ver(s))).toBeNull();
    const outro = criarPedidos();
    outro.pedir({ type: 'PlaceBlueprint', buildingId: 'inn', ...naVila(38, 35) }, s0.tick);
    expect(outro.ouvir(s, ver(s))).toBeNull();
  });
});
