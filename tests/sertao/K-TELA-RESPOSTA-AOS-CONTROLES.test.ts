// O que a mao recebe de volta no mesmo quadro: a fileira que o arrasto escolhe e o sinal de que a ordem saiu.
import { describe, expect, it } from 'vitest';
import { criarEntradaDoMapa } from '../../src/input/colocar';
import type { GestosMilitares, PontoNoMundo } from '../../src/input/colocar';
import { criarFerramenta } from '../../src/input/ferramenta';
import type { Command } from '../../src/sim/commands';
import { gameData } from '../../src/sim/data';
import { hashDoEstado } from '../../src/sim/hash-do-estado';
import type { GameState } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { criarRecorte, naVila } from '../../src/three/sertao/recorte';
import type { Recibo } from '../../src/three/sertao/nucleo/camada';
import { fileiraDaMira, reciboDoComando, somarRecibo } from '../../src/three/sertao/sinais/recibo';
import { criarVisaoLocal } from '../../src/three/sertao/ponte/visao-local';
import { abrirTela } from './apoio';

const s0 = step(criarRecorte(7), []);
const visao = criarVisaoLocal(0);
visao.sincronizar(s0);
const doLado = (s: GameState, lado: number, ...tipos: string[]): string[] => s.unidades.ordem.filter((id) => { const u = s.unidades.porId[id]!; return u.lado === lado && tipos.includes(u.tipo); });
const tropa = doLado(s0, 0, 'militia', 'bowman', 'knight');
const campo = naVila(48, 44);
/** O arrasto para o leste, em pontos do mapa. */
const mira = (dx: number, dy: number): { tile: { gx: number; gy: number }; de: PontoNoMundo; ate: PontoNoMundo } => ({ tile: campo, de: { x: 1000, y: 1000 }, ate: { x: 1000 + dx, y: 1000 + dy } });
const chaves = (lista: readonly { gx: number; gy: number }[]): string[] => lista.map((t) => `${String(t.gx)},${String(t.gy)}`).sort();

describe('K-TELA-RESPOSTA-AOS-CONTROLES', () => {
  it('a mira existe do aperto a soltura do botao direito, e some com Esc ou fora do mapa', () => {
    const ferramenta = criarFerramenta();
    const ordens: string[] = [];
    const gestos: GestosMilitares = { aoClicarVazio: () => undefined, aoCaixa: () => undefined, aoOrdenar: () => { ordens.push('ordem'); } };
    const entrada = criarEntradaDoMapa(ferramenta, () => { ordens.push('comando'); }, undefined, gestos);
    const [de, ate] = [{ x: 10, y: 10 }, { x: 90, y: 10 }];
    expect(entrada.mira()).toBeNull();
    entrada.aoClicarDireito(campo, de);
    expect(entrada.mira()).toEqual({ tile: campo, de, ate: de });
    entrada.aoArrastar({ gx: campo.gx + 1, gy: campo.gy }, ate);
    expect(entrada.mira()).toEqual({ tile: campo, de, ate });
    entrada.aoSoltarDireito(ate);
    expect(entrada.mira()).toBeNull();
    expect(ordens).toEqual(['ordem']);
    entrada.aoClicarDireito(campo, de);
    entrada.aoSairDoMapa();
    expect(entrada.mira()).toBeNull();
    // largado o gesto, soltar o botao nao manda mais nada
    entrada.aoSoltarDireito(ate);
    expect(ordens).toEqual(['ordem']);
  });

  it('a fileira mostrada e a que a regra manda fazer, em qualquer frente', () => {
    const arrastos: readonly (readonly [number, number, number])[] = [[0, -90, 0], [90, -90, 1], [90, 0, 2], [90, 90, 3], [0, 90, 4], [-90, 90, 5], [-90, 0, 6], [-90, -90, 7]];
    for (const [dx, dy, direcao] of arrastos) {
      const previa = fileiraDaMira(s0, tropa, mira(dx, dy), null, gameData);
      expect(previa?.direcao, `arrasto ${String(dx)},${String(dy)}`).toBe(direcao);
      const depois = step(s0, [{ type: 'MoveUnits', unidades: tropa, destino: campo, direcao }]);
      const alvos = tropa.map((id) => { const u = depois.unidades.porId[id]!; return u.fsmData.alvoTile ?? { gx: u.gx, gy: u.gy }; });
      expect(chaves(previa!.lugares), `frente ${String(direcao)}`).toEqual(chaves(alvos));
    }
  });

  it('clique curto, mao vazia e tropa que nao e daqui nao mostram fileira', () => {
    expect(fileiraDaMira(s0, tropa, mira(3, 0), null, gameData)).toBeNull();
    expect(fileiraDaMira(s0, tropa, null, null, gameData)).toBeNull();
    expect(fileiraDaMira(s0, [], mira(90, 0), null, gameData)).toBeNull();
  });

  it('a fileira nao muda com o que o jogador nao ve, e nao mexe na partida', () => {
    const antes = hashDoEstado(s0);
    const escondido = doLado(s0, 1, 'militia')[0]!;
    const comInimigoNoLugar: GameState = { ...s0, unidades: { ...s0.unidades, porId: { ...s0.unidades.porId, [escondido]: { ...s0.unidades.porId[escondido]!, ...campo } } } };
    expect(fileiraDaMira(comInimigoNoLugar, tropa, mira(90, 0), null, gameData)).toEqual(fileiraDaMira(s0, tropa, mira(90, 0), null, gameData));
    expect(hashDoEstado(s0)).toBe(antes);
  });

  it('as colunas escolhidas no painel valem na fileira mostrada', () => {
    const cabras = doLado(s0, 0, 'militia');
    const emDuas = fileiraDaMira(s0, cabras, mira(90, 0), 2, gameData)!;
    // olhando para o leste, cada fileira e uma coluna do mapa
    expect(new Set(emDuas.lugares.map((t) => t.gx)).size).toBe(3);
    const depois = step(s0, [{ type: 'MoveUnits', unidades: cabras, destino: campo, direcao: 2, colunas: 2 }]);
    expect(chaves(emDuas.lugares)).toEqual(chaves(cabras.map((id) => depois.unidades.porId[id]!.fsmData.alvoTile!)));
  });

  it('toda ordem militar tem o seu sinal, com quem a recebeu', () => {
    const bando = (tipo: string): string => s0.grupos!.lista.find((g) => g.lado === 0 && g.membros.includes(doLado(s0, 0, tipo)[0]!))!.id;
    const alvo = doLado(s0, 1, 'militia')[0]!;
    const cabras = doLado(s0, 0, 'militia');
    const casos: readonly (readonly [Command, Recibo['tipo'], number, string | null])[] = [
      [{ type: 'MoveUnits', unidades: cabras, destino: campo }, 'marchar', 6, null],
      [{ type: 'AttackUnit', unidades: cabras, alvo }, 'atacar', 6, alvo],
      [{ type: 'AttackBuilding', unidades: cabras, predio: 'p9' }, 'atacar', 6, 'p9'],
      [{ type: 'HaltGroup', grupo: bando('militia') }, 'parar', 6, null],
      [{ type: 'SplitGroup', grupo: bando('militia') }, 'dividir', 6, null],
      [{ type: 'LinkGroups', de: bando('militia'), para: bando('bowman') }, 'juntar', 12, null],
      [{ type: 'StormAttack', unidades: cabras }, 'investir', 6, null],
      [{ type: 'FeedUnits', unidades: cabras }, 'comer', 6, null],
      [{ type: 'ConvertUnit', padre: 'u1', alvo }, 'converter', 1, alvo],
    ];
    for (const [comando, tipo, homens, mirado] of casos) {
      const r = reciboDoComando(s0, visao, comando);
      expect(r, comando.type).toMatchObject({ tipo, alvo: mirado });
      expect(r!.tropa, comando.type).toHaveLength(homens);
    }
    expect(reciboDoComando(s0, visao, { type: 'PlaceRoad', tiles: [campo] })).toBeNull();
    // a planta bate no chao do lote dela, e ja diz se pela conta da tela ela cabe
    expect(reciboDoComando(s0, visao, { type: 'PlaceBlueprint', buildingId: 'bakery', ...naVila(29, 36) })).toMatchObject({ tipo: 'plantar', lote: { ...naVila(29, 36), largo: 3, fundo: 3, cabe: true } });
    expect(reciboDoComando(s0, visao, { type: 'PlaceBlueprint', buildingId: 'bakery', ...naVila(25, 35) })?.lote?.cabe).toBe(false);
  });

  it('dois bandos no mesmo gesto sao um sinal so; gesto novo troca o sinal', () => {
    const a = somarRecibo(null, { tipo: 'parar', tropa: ['u1', 'u2'], alvo: null, lote: null }, 50);
    const b = somarRecibo(a, { tipo: 'parar', tropa: ['u2', 'u3'], alvo: null, lote: null }, 50);
    expect(b).toEqual({ tipo: 'parar', tropa: ['u1', 'u2', 'u3'], alvo: null, lote: null, desdeMs: 50 });
    expect(somarRecibo(b, { tipo: 'marchar', tropa: ['u9'], alvo: null, lote: null }, 50).tropa).toEqual(['u9']);
    expect(somarRecibo(b, { tipo: 'parar', tropa: ['u9'], alvo: null, lote: null }, 51).tropa).toEqual(['u9']);
  });

  it('o sinal entra no primeiro quadro e sai sozinho; a fileira poe um lugar por homem no chao', () => {
    const t = abrirTela(0, campo.gx - 8, campo.gy - 4, 30);
    t.passo(s0);
    t.quadro();
    expect(t.mundo.sinais.marcas).toBe(0);
    // os quadros do teste andam de 100 em 100 ms: este e o de 200
    const recibo: Recibo = { tipo: 'parar', tropa: doLado(s0, 0, 'militia'), alvo: null, lote: null, desdeMs: 200 };
    t.quadro({ recibo });
    expect(t.mundo.sinais.marcas).toBe(6);
    for (let i = 0; i < 6; i += 1) t.quadro({ recibo });
    expect(t.mundo.sinais.marcas).toBe(0);
    const fileira = fileiraDaMira(s0, tropa, mira(90, 0), null, gameData)!;
    t.quadro({ fileira });
    expect(t.mundo.sinais.marcas).toBeGreaterThan(tropa.length);
    t.mundo.descartar();
  });
});
