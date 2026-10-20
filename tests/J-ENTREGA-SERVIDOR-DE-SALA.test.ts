/**
 * J-ENTREGA-SERVIDOR-DE-SALA (M4) — a sim: `Surrender` e `criarPartidaEmRede`; as regras do saguao e o servidor
 * de verdade entram nas proximas tarefas deste arquivo.
 */
import { describe, expect, it } from 'vitest';
import { gameData } from '../src/sim/data';
import { resultadoDaPartida } from '../src/sim/partida';
import { step } from '../src/sim/tick';
import { doisHumanos, LADO_A, LADO_B } from './helpers/dois-humanos';

describe('Surrender (tarefa 1)', () => {
  it('o lado que desiste perde e o outro vence, pelo step', () => {
    const s0 = doisHumanos();
    expect(resultadoDaPartida(s0, LADO_A, gameData)).toBe('em-curso');
    const s1 = step(s0, [{ type: 'Surrender', lado: LADO_B }], gameData);
    expect(resultadoDaPartida(s1, LADO_B, gameData)).toBe('perdeu');
    expect(resultadoDaPartida(s1, LADO_A, gameData)).toBe('venceu');
    expect(s1.partida?.tick).toBe(s1.tick);
  });

  it('vale o lado do turno, nao o de quem escreveu: o outro lado segue em curso', () => {
    const s1 = step(doisHumanos(), [{ type: 'Surrender', lado: LADO_A }], gameData);
    expect(resultadoDaPartida(s1, LADO_A, gameData)).toBe('perdeu');
    expect(resultadoDaPartida(s1, LADO_B, gameData)).toBe('venceu');
  });

  it('persiste nos ticks seguintes e nao e recusado em paz', () => {
    let s = step(doisHumanos(), [{ type: 'Surrender', lado: LADO_B }], gameData);
    for (let i = 0; i < 20; i += 1) s = step(s, [], gameData);
    expect(resultadoDaPartida(s, LADO_B, gameData)).toBe('perdeu');
    expect(s.events.some((e) => e.type === 'command-rejected')).toBe(false);
  });

  it('desistir duas vezes e inofensivo', () => {
    const a = step(doisHumanos(), [{ type: 'Surrender', lado: LADO_B }], gameData);
    const b = step(a, [{ type: 'Surrender', lado: LADO_B }], gameData);
    expect(b.desistiram).toEqual([LADO_B]);
  });
});

import { criarPartidaEmRede, ID_DO_MAPA_EM_REDE } from '../src/sim/cenario';
import type { LadoDaPartidaEmRede } from '../src/sim/cenario';
import { hashDoEstado } from '../src/sim/hash-do-estado';

const DOIS_HUMANOS: LadoDaPartidaEmRede[] = [
  { lado: 0, tipo: 'humano', nome: 'Ana', faccao: 'sertao' },
  { lado: 1, tipo: 'humano', nome: 'Bia', faccao: 'sertao' },
];
const HUMANO_E_IA: LadoDaPartidaEmRede[] = [
  { lado: 0, tipo: 'humano', nome: 'Ana', faccao: 'sertao' },
  { lado: 1, tipo: 'ia', dificuldade: 'dificil', nome: 'IA', faccao: 'sertao' },
];

describe('criarPartidaEmRede (aceite 2)', () => {
  it('e pura: mesma entrada, mesmo hash; outra semente, outro hash', () => {
    const a = criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, DOIS_HUMANOS, gameData);
    const b = criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, DOIS_HUMANOS, gameData);
    expect(hashDoEstado(a)).toBe(hashDoEstado(b));
    expect(hashDoEstado(criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 8, DOIS_HUMANOS, gameData))).not.toBe(hashDoEstado(a));
  });

  it('ladosHumanos e state.ia batem com as vagas', () => {
    const dois = criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, DOIS_HUMANOS, gameData);
    expect(dois.ladosHumanos).toEqual([0, 1]);
    expect(dois.ia).toBeUndefined();
    const solo = criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, HUMANO_E_IA, gameData);
    expect(solo.ladosHumanos).toEqual([0]);
    expect(Object.keys(solo.ia ?? {})).toEqual(['1']);
    expect(solo.ia?.['1']?.nivel).toBe('dificil');
  });

  it('cada lado tem a sua vila e a nevoa de cada humano existe', () => {
    const e = criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, DOIS_HUMANOS, gameData);
    for (const lado of [0, 1]) {
      expect(e.predios.ordem.some((id) => e.predios.porId[id]?.lado === lado)).toBe(true);
      expect(e.unidades.ordem.some((id) => e.unidades.porId[id]?.lado === lado)).toBe(true);
      expect(Object.keys(e.descoberto ?? {})).toContain(String(lado));
    }
  });

  it('recusa mapa desconhecido, lados fora de 0 e 1 e IA no lado 0', () => {
    expect(() => criarPartidaEmRede('nao-existe', 7, DOIS_HUMANOS, gameData)).toThrow(/mapa/);
    expect(() => criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, [DOIS_HUMANOS[0]!], gameData)).toThrow(/lados/);
    expect(() => criarPartidaEmRede(ID_DO_MAPA_EM_REDE, 7, [{ ...HUMANO_E_IA[1]!, lado: 0 }, { ...DOIS_HUMANOS[1]! }], gameData)).toThrow(/IA/);
  });
});

import {
  aplicarMensagemDoSaguao, ALFABETO_DO_CODIGO, criarSala, entrar, gerarCodigo, ladosDoInicio, podeIniciar, TAMANHO_DO_CODIGO,
} from '../server/src/salas';
import type { Sala } from '../server/src/salas';
import { criarMesaDeTurnos } from '../src/rede/mesa-de-turnos';

let contadorDeToken = 0;
const token = (): string => `t${(contadorDeToken += 1)}`;
const DONO = 0;
const CONVIDADO = 1;

/** Uma sala com o dono e o convidado dentro (nenhum pronto). */
function salaComDois(): Sala {
  const base = criarSala('ABCD', 'Ana', 'tk-dono');
  const r = entrar(base, 'Bia', undefined, token);
  if (!r.ok) throw new Error('entrar falhou');
  return r.sala;
}
const ok = (r: ReturnType<typeof aplicarMensagemDoSaguao>): Sala => {
  if (!r.ok) throw new Error(`recusado: ${r.erro.codigo}`);
  return r.sala;
};
const codigoDoErro = (r: ReturnType<typeof aplicarMensagemDoSaguao>): string | null => (r.ok ? null : r.erro.codigo);

describe('regras do saguao por tabela (aceite 1)', () => {
  it('so o dono muda vaga, muda mapa e inicia', () => {
    const s = salaComDois();
    expect(codigoDoErro(aplicarMensagemDoSaguao(s, CONVIDADO, { t: 'vaga', indice: 1, tipo: 'fechada' }))).toBe('nao-e-o-dono');
    expect(codigoDoErro(aplicarMensagemDoSaguao(s, CONVIDADO, { t: 'mapa', id: 'sertao-128' }))).toBe('nao-e-o-dono');
    expect(codigoDoErro(aplicarMensagemDoSaguao(s, CONVIDADO, { t: 'iniciar' }))).toBe('nao-e-o-dono');
  });

  it('nao inicia com humano nao pronto, nem com menos de 2 lados; inicia com todos prontos', () => {
    const sozinho = criarSala('ABCD', 'Ana', 'tk-dono');
    expect(podeIniciar(sozinho)).toEqual({ ok: false, motivo: 'falta 1 jogador entrar' });
    const s = salaComDois();
    expect(podeIniciar(s)).toEqual({ ok: false, motivo: 'falta 2 jogador ficar pronto' });
    expect(codigoDoErro(aplicarMensagemDoSaguao(s, DONO, { t: 'iniciar' }))).toBe('mensagem-invalida');
    const umPronto = ok(aplicarMensagemDoSaguao(s, DONO, { t: 'pronto', sim: true }));
    expect(podeIniciar(umPronto)).toEqual({ ok: false, motivo: 'falta 1 jogador ficar pronto' });
    const todos = ok(aplicarMensagemDoSaguao(umPronto, CONVIDADO, { t: 'pronto', sim: true }));
    expect(podeIniciar(todos)).toEqual({ ok: true });
    const r = aplicarMensagemDoSaguao(todos, DONO, { t: 'iniciar' });
    expect(r.ok && r.iniciou).toBe(true);
    expect(r.ok && r.sala.comecou).toBe(true);
  });

  it('a vaga de IA conta como pronta e como lado; vaga aberta vazia nao e lado', () => {
    const sozinho = criarSala('ABCD', 'Ana', 'tk-dono');
    const comIa = ok(aplicarMensagemDoSaguao(sozinho, DONO, { t: 'vaga', indice: 1, tipo: 'ia-dificil' }));
    expect(podeIniciar(comIa)).toEqual({ ok: false, motivo: 'falta 1 jogador ficar pronto' });
    const pronto = ok(aplicarMensagemDoSaguao(comIa, DONO, { t: 'pronto', sim: true }));
    expect(podeIniciar(pronto)).toEqual({ ok: true });
    expect(ladosDoInicio(pronto)).toEqual([
      { lado: 0, tipo: 'humano', nome: 'Ana', faccao: 'sertao' },
      { lado: 1, tipo: 'ia', dificuldade: 'dificil', nome: 'IA', faccao: 'sertao' },
    ]);
    const fechada = ok(aplicarMensagemDoSaguao(pronto, DONO, { t: 'vaga', indice: 1, tipo: 'fechada' }));
    expect(ladosDoInicio(fechada)).toHaveLength(1);
  });

  it('vaga ocupada por humano e a do dono nao mudam; mapa desconhecido e recusado', () => {
    const s = salaComDois();
    expect(codigoDoErro(aplicarMensagemDoSaguao(s, DONO, { t: 'vaga', indice: 1, tipo: 'ia-facil' }))).toBe('mensagem-invalida');
    expect(codigoDoErro(aplicarMensagemDoSaguao(s, DONO, { t: 'vaga', indice: 0, tipo: 'ia-facil' }))).toBe('mensagem-invalida');
    expect(codigoDoErro(aplicarMensagemDoSaguao(s, DONO, { t: 'vaga', indice: 9, tipo: 'fechada' }))).toBe('mensagem-invalida');
    expect(codigoDoErro(aplicarMensagemDoSaguao(s, DONO, { t: 'mapa', id: 'nao-existe' }))).toBe('mensagem-invalida');
  });

  it('entrar: sala cheia, ja comecou e nome invalido devolvem o erro certo; o token recupera a vaga', () => {
    const cheia = salaComDois();
    const r = entrar(cheia, 'Cris', undefined, token);
    expect(r.ok ? null : r.erro.codigo).toBe('sala-cheia');
    const naVaga = cheia.vagas[1]!;
    const volta = entrar(cheia, 'Bia', naVaga.token, token);
    expect(volta.ok && volta.indice).toBe(1);
    const comecada: Sala = { ...cheia, comecou: true };
    const c = entrar(comecada, 'Cris', undefined, token);
    expect(c.ok ? null : c.erro.codigo).toBe('ja-comecou');
    for (const nome of ['', '   ', 'x'.repeat(25)]) {
      const n = entrar(criarSala('ABCD', 'Ana', 'tk'), nome, undefined, token);
      expect(n.ok ? null : n.erro.codigo).toBe('mensagem-invalida');
    }
    expect(codigoDoErro(aplicarMensagemDoSaguao(comecada, DONO, { t: 'pronto', sim: true }))).toBe('ja-comecou');
  });

  it('faccao e pronto sao do proprio jogador; o dono saindo encerra a sala, o convidado libera a vaga', () => {
    const s = salaComDois();
    const comFaccao = ok(aplicarMensagemDoSaguao(s, CONVIDADO, { t: 'faccao', id: 'cangaco' }));
    expect(comFaccao.vagas[1]!.faccao).toBe('cangaco');
    expect(comFaccao.vagas[0]!.faccao).toBe('sertao');
    const r = aplicarMensagemDoSaguao(s, DONO, { t: 'sair' });
    expect(r.ok && r.encerrada).toBe(true);
    const livre = ok(aplicarMensagemDoSaguao(s, CONVIDADO, { t: 'sair' }));
    expect(livre.vagas[1]!.token).toBeUndefined();
    expect(entrar(livre, 'Cris', undefined, token).ok).toBe(true);
  });

  it('o codigo so usa o alfabeto e nao repete um vivo (10 000 sorteios com gerador semeado)', () => {
    let x = 12345;
    const sorteio = (n: number): number => {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
      return (x >>> 16) % n;
    };
    const vivos = new Set<string>();
    for (let i = 0; i < 10_000; i += 1) {
      const codigo = gerarCodigo(sorteio, vivos);
      expect(codigo).toHaveLength(TAMANHO_DO_CODIGO);
      for (const ch of codigo) expect(ALFABETO_DO_CODIGO).toContain(ch);
      expect(vivos.has(codigo)).toBe(false);
      vivos.add(codigo);
    }
    expect(ALFABETO_DO_CODIGO).not.toMatch(/[01OI]/);
    // colisao forcada: o primeiro sorteio repete um vivo e o gerador tenta de novo
    const seq = [0, 0, 0, 0, 1, 1, 1, 1];
    let k = 0;
    expect(gerarCodigo(() => seq[k++]!, new Set(['AAAA']))).toBe('BBBB');
  });
});

describe('mesa de turnos: desistir (queda do M4)', () => {
  it('libera os turnos sem o lado caido e poe o Surrender dele uma vez so', () => {
    const mesa = criarMesaDeTurnos([0, 1], 2);
    mesa.inicio();
    // o lado 0 manda o pacote do tick 3; o lado 1 caiu e nunca mandou
    expect(mesa.receber(0, { t: 'pacote', tick: 3, comandos: [] })).toEqual([{ t: 'esperando', lados: [1] }]);
    const liberados = mesa.desistir(1);
    expect(liberados).toEqual([{ t: 'turno', tick: 3, comandos: [{ type: 'Surrender', lado: 1 }] }]);
    expect(mesa.receber(0, { t: 'pacote', tick: 4, comandos: [] })).toEqual([{ t: 'turno', tick: 4, comandos: [] }]);
    expect(mesa.desistir(1)).toEqual([]);
    // o que o lado caido mandar depois e ignorado
    expect(mesa.receber(1, { t: 'pacote', tick: 5, comandos: [{ type: 'Surrender' }] })).toEqual([]);
  });

  it('o hash do lado caido nao e esperado', () => {
    const mesa = criarMesaDeTurnos([0, 1], 2);
    mesa.desistir(1);
    expect(mesa.receber(0, { t: 'hash', tick: 10, hash: 'aa' })).toEqual([]);
  });
});
