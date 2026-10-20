/**
 * J-TELA-SALA-POR-LINK (M4) — o que da para provar sem navegador: a URL, o cliente da sala (sobre um canal de mentira),
 * o texto do "Comecar" desabilitado e o fim da partida visto pelo lado de quem pergunta. O saguao em DOM e o jogo nos
 * dois navegadores sao o roteiro `tools/shots/J-TELA-SALA-POR-LINK.js`; o build com caminhos absolutos (aceite 5), o
 * `tests/J-ENTREGA-SERVIDOR-DE-SALA-build.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import { criarClienteDeSala } from '../src/rede/cliente-de-sala';
import type { GavetaDeTokens } from '../src/rede/cliente-de-sala';
import type { MensagemDoCliente, MensagemDoServidor } from '../src/rede/protocolo-da-sala';
import type { Canal } from '../src/rede/transporte-ws';
import { codigoDaSalaNoCaminho, enderecoDoServidor, pedeSalaNova } from '../src/sala-na-url';
import { gameData } from '../src/sim/data';
import { step } from '../src/sim/tick';
import { fimDoLado, textoDoFim } from '../src/ui/fim-de-partida';
import { textoDoMotivo } from '../src/ui/saguao';
import { doisHumanos } from './helpers/dois-humanos';

function canalDeMentira(): { canal: Canal; enviadas: MensagemDoCliente[]; receber(m: MensagemDoServidor): void; fechar(): void } {
  const enviadas: MensagemDoCliente[] = [];
  const ouvintes: Array<(m: MensagemDoServidor) => void> = [];
  const aoFechar: Array<() => void> = [];
  return {
    enviadas,
    receber: (m) => { for (const o of ouvintes) o(m); },
    fechar: () => { for (const f of aoFechar) f(); },
    canal: {
      enviar: (m) => { enviadas.push(m); },
      ouvir: (fn) => { ouvintes.push(fn); return () => undefined; },
      ouvirLockstep: () => undefined,
      aoFechar: (fn) => { aoFechar.push(fn); },
      fechar: () => undefined,
    },
  };
}

function gaveta(): GavetaDeTokens & { itens: Map<string, string> } {
  const itens = new Map<string, string>();
  return { itens, getItem: (k) => itens.get(k) ?? null, setItem: (k, v) => { itens.set(k, v); }, removeItem: (k) => { itens.delete(k); } };
}

const sala = (extra: Partial<Extract<MensagemDoServidor, { t: 'sala' }>> = {}): MensagemDoServidor => ({
  t: 'sala', codigo: 'ABCD', dono: 0, mapa: 'sertao-128', velocidade: 1, nevoaCompartilhada: true, voceE: 0, token: 'tk',
  vagas: [
    { indice: 0, tipo: 'aberta', time: null, nome: 'Ana', faccao: 'sertao', pronto: false, conectado: true },
    { indice: 1, tipo: 'aberta', time: null, pronto: false, conectado: false },
  ],
  ...extra,
});

describe('J-TELA-SALA-POR-LINK — a URL', () => {
  it('o codigo vem de /sala/<4 letras>, em maiusculas; o resto do caminho nao e sala', () => {
    expect(codigoDaSalaNoCaminho('/sala/ABCD')).toBe('ABCD');
    expect(codigoDaSalaNoCaminho('/sala/abcd/')).toBe('ABCD');
    for (const ruim of ['/', '/sala/', '/sala/ABC', '/sala/ABCDE', '/outra/ABCD', '/sala/AB-D']) expect(codigoDaSalaNoCaminho(ruim)).toBeNull();
  });
  it('?sala=nova e o Criar outra sala; o servidor e o host da pagina em /ws, ou o de ?servidor=', () => {
    expect(pedeSalaNova('?sala=nova')).toBe(true);
    expect(pedeSalaNova('?menu')).toBe(false);
    expect(enderecoDoServidor({ protocol: 'https:', host: 'jogo.exemplo.com', search: '' })).toBe('wss://jogo.exemplo.com/ws');
    expect(enderecoDoServidor({ protocol: 'http:', host: 'localhost:5175', search: '?servidor=127.0.0.1:9000' })).toBe('ws://127.0.0.1:9000/ws');
  });
});

describe('J-TELA-SALA-POR-LINK — o cliente da sala', () => {
  it('criar leva ao saguao, guarda o token em sala:<codigo> e o entrar o reenvia', () => {
    const c = canalDeMentira();
    const g = gaveta();
    const cliente = criarClienteDeSala(c.canal, g);
    expect(cliente.situacao().fase).toBe('conectando');
    cliente.aberto();
    expect(cliente.situacao().fase).toBe('fora-da-sala');
    cliente.criar('Ana');
    expect(c.enviadas).toEqual([{ t: 'criar', nome: 'Ana' }]);
    c.receber(sala());
    expect(cliente.situacao().fase).toBe('saguao');
    expect(g.itens.get('sala:ABCD')).toBe('tk');
    // outra aba da mesma pessoa, mesma gaveta: o entrar leva o token
    const outro = criarClienteDeSala(canalDeMentira().canal, g);
    const c2 = canalDeMentira();
    const comToken = criarClienteDeSala(c2.canal, g);
    comToken.aberto();
    comToken.entrar('ABCD', 'Ana');
    expect(c2.enviadas).toEqual([{ t: 'entrar', codigo: 'ABCD', nome: 'Ana', token: 'tk' }]);
    expect(outro.situacao().fase).toBe('conectando');
  });

  it('sala-inexistente leva a tela propria; outro erro so aparece como erro', () => {
    const c = canalDeMentira();
    const cliente = criarClienteDeSala(c.canal, null);
    cliente.aberto();
    c.receber({ t: 'erro', codigo: 'sala-cheia', texto: 'cheia' });
    expect(cliente.situacao().fase).toBe('fora-da-sala');
    expect(cliente.situacao().erro?.codigo).toBe('sala-cheia');
    c.receber({ t: 'erro', codigo: 'sala-inexistente', texto: 'x' });
    expect(cliente.situacao().fase).toBe('sem-sala');
  });

  it('o inicio muda a fase; a queda do socket antes da partida e sem-conexao', () => {
    const c = canalDeMentira();
    const cliente = criarClienteDeSala(c.canal, null);
    cliente.aberto();
    c.receber(sala());
    c.receber({ t: 'inicio', semente: 1, mapa: 'sertao-128', lados: [], ladoLocal: 0, atrasoTicks: 2, hashACadaTicks: 10, velocidade: 1, nevoaCompartilhada: true });
    expect(cliente.situacao().fase).toBe('partida');
    c.fechar();
    expect(cliente.situacao().fase).toBe('partida');
    const d = canalDeMentira();
    const antes = criarClienteDeSala(d.canal, null);
    antes.aberto();
    d.fechar();
    expect(antes.situacao().fase).toBe('sem-conexao');
  });

  it('o motivo do Comecar: falta jogador, falta pronto, ou nada para o dono; o convidado nunca ve motivo', () => {
    const c = canalDeMentira();
    const cliente = criarClienteDeSala(c.canal, null);
    cliente.aberto();
    c.receber(sala());
    expect(cliente.motivoDeNaoComecar()).toBe('falta 1 jogador entrar');
    c.receber(sala({ vagas: [
      { indice: 0, tipo: 'aberta', time: null, nome: 'Ana', pronto: true, conectado: true },
      { indice: 1, tipo: 'aberta', time: null, nome: 'Bia', pronto: false, conectado: true },
    ] }));
    expect(cliente.motivoDeNaoComecar()).toBe('falta 1 jogador ficar pronto');
    c.receber(sala({ vagas: [
      { indice: 0, tipo: 'aberta', time: null, nome: 'Ana', pronto: true, conectado: true },
      { indice: 1, tipo: 'ia-medio', time: null, nome: 'IA', pronto: true, conectado: false },
    ] }));
    expect(cliente.motivoDeNaoComecar()).toBeNull();
    c.receber(sala({ voceE: 1 }));
    expect(cliente.motivoDeNaoComecar()).toBeNull();
    expect(textoDoMotivo('falta 1 jogador entrar')).toBe('falta 1 jogador entrar');
    expect(textoDoMotivo(null)).toBeNull();
  });

  it('sair avisa o servidor, apaga o token e volta para fora da sala', () => {
    const c = canalDeMentira();
    const g = gaveta();
    const cliente = criarClienteDeSala(c.canal, g);
    cliente.aberto();
    c.receber(sala());
    cliente.sair();
    expect(c.enviadas.at(-1)).toEqual({ t: 'sair' });
    expect(g.itens.has('sala:ABCD')).toBe(false);
    expect(cliente.situacao().fase).toBe('fora-da-sala');
  });
});

describe('J-TELA-SALA-POR-LINK — o fim da partida visto por cada lado', () => {
  it('com o lado 1 desistindo, o lado 0 ve vitoria e o lado 1 ve derrota (e no solo nada muda)', () => {
    const fim = step(doisHumanos(), [{ type: 'Surrender', lado: 2 }], gameData);
    expect(fim.partida?.fim).toBe('vitoria'); // o do primeiro humano (o lado 0)
    expect(fimDoLado(fim, 0)).toBe('vitoria');
    expect(fimDoLado(fim, 2)).toBe('derrota');
    expect(fimDoLado(fim, null)).toBe('vitoria');
    expect(textoDoFim(fim, undefined, null, undefined, 2)?.titulo).not.toBe(textoDoFim(fim, undefined, null, undefined, 0)?.titulo);
    // em curso nao ha fim para ninguem
    expect(fimDoLado(doisHumanos(), 2)).toBeUndefined();
  });
});
