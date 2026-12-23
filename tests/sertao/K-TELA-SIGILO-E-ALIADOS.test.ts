// O que a tela promete antes da regra decidir nao conta o que o lado nao viu; e quem e aliado nao vira alvo no clique.
import { describe, expect, it } from 'vitest';
import tabelaDeSom from '../../data/som.json';
import type { Ferramenta } from '../../src/input/ferramenta';
import { fontesDeTrabalho } from '../../src/render/som-do-trabalho';
import type { DadosDoTrabalho } from '../../src/render/som-do-trabalho';
import type { Command } from '../../src/sim/commands';
import { gameData } from '../../src/sim/data';
import { chaveDeTile } from '../../src/sim/estradas';
import { comDonoDoTile } from '../../src/sim/state';
import type { GameState, PredioCompleto, Unidade } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { linhasDaPrevia, textoDaRecusaNoChao } from '../../src/three/sertao/interface/etiqueta';
import type { Mao } from '../../src/three/sertao/nucleo/camada';
import { criarVisaoLocal } from '../../src/three/sertao/ponte/visao-local';
import type { VisaoLocal } from '../../src/three/sertao/ponte/visao-local';
import { criarRecorte, naVila } from '../../src/three/sertao/recorte';
import { criarPedidos, lerPrevia } from '../../src/three/sertao/sinais/previa';
import type { Previa } from '../../src/three/sertao/sinais/previa';
import { fileiraDaMira, reciboDoComando } from '../../src/three/sertao/sinais/recibo';
import type { Fileiras } from '../../src/three/sertao/materia/lote-unico';
import { guardarDesvio, lutaDoBando, SEM_DESVIO } from '../../src/three/sertao/sinais/luta';
import { ordemDeConversao, ordemDoBotaoDireito } from '../../src/ui/ordem-militar';
import { abrirTela } from './apoio';

const base = step(criarRecorte(7), []);
/** Tudo descoberto, e nenhum olho nosso perto daqui: o lado ja passou, mas nao ve agora. */
const passado: GameState = { ...base, descoberto: { ...base.descoberto, 0: base.descoberto!['0']!.map(() => -1) } };
const longe = naVila(60, 38);
const comCasa = (s: GameState, lado = 1): GameState => {
  const molde = s.predios.ordem.map((id) => s.predios.porId[id]!).find((p) => p.tipo === 'bakery') as PredioCompleto;
  const casa: PredioCompleto = { ...molde, id: 'oculta', lado, ...longe, ocupante: null };
  return { ...s, predios: { porId: { ...s.predios.porId, oculta: casa }, ordem: [...s.predios.ordem, 'oculta'] } };
};
const ver = (s: GameState, lado = 0): VisaoLocal => { const v = criarVisaoLocal(lado); v.sincronizar(s); return v; };
const mao = (f: Partial<Ferramenta>, celula: Mao['celula'], trecho: Mao['trecho'] = null): Mao => ({ ferramenta: { modo: 'nenhum', predioAtivo: null, culturaAtiva: null, ...f }, celula, trecho } as unknown as Mao);
const previa = (s: GameState, m: Mao, v = ver(s)): Previa | null => lerPrevia(s, v, m);
const tropa = base.unidades.ordem.filter((id) => { const u = base.unidades.porId[id]!; return u.lado === 0 && u.tipo === 'militia'; });

describe('K-TELA-SIGILO-E-ALIADOS a promessa da tela', () => {
  const casos: readonly (readonly [string, Mao])[] = [
    ['planta', mao({ modo: 'predio', predioAtivo: 'bakery' }, longe)],
    ['planta colada', mao({ modo: 'predio', predioAtivo: 'bakery' }, { gx: longe.gx - 3, gy: longe.gy })],
    ['rua', mao({ modo: 'estrada' }, longe, [longe, { gx: longe.gx + 1, gy: longe.gy }])],
    ['roca', mao({ modo: 'campo', culturaAtiva: 'corn' }, longe, [longe])],
  ];
  it.each(casos)('a previa da %s e a mesma com e sem a casa que ninguem viu', (_nome, m) => {
    expect(ver(comCasa(passado)).predio('oculta')).toBe(false);
    const sem = previa(passado, m);
    expect(previa(comCasa(passado), m)).toEqual(sem);
    expect(linhasDaPrevia(previa(comCasa(passado), m)!)).toEqual(linhasDaPrevia(sem!));
  });

  it('a mesma casa a vista muda a previa: a comparacao enxerga', () => {
    const espia = tropa[0]!;
    const comOlho = (s: GameState): GameState => ({ ...s, unidades: { ...s.unidades, porId: { ...s.unidades.porId, [espia]: { ...s.unidades.porId[espia]!, gx: longe.gx + 1, gy: longe.gy + 4 } } } });
    const m = casos[0]![1];
    expect(previa(comOlho(passado), m)).toMatchObject({ cabe: true });
    expect(previa(comOlho(comCasa(passado)), m)).toMatchObject({ cabe: false, motivo: 'sobreposicao' });
  });

  it('marcacao, roca e corte de outro bando fora da vista nao entram na conta', () => {
    const chave = chaveDeTile(longe);
    const marcada = comDonoDoTile({ ...passado, estradasPlanejadas: { ...passado.estradasPlanejadas, [chave]: true as const } }, [chave], 1);
    const m = casos[0]![1];
    expect(previa(marcada, m)).toEqual(previa(passado, m));
    const v = ver(passado);
    const roca: GameState = { ...passado, recursos: { ...passado.recursos, [chave]: { tipo: 'corn', quantidade: 0 } } };
    v.sincronizar(roca);
    expect(previa(roca, m, v)).toEqual(previa(passado, m));
    expect(v.recursos.has(chave)).toBe(false);
    // chega um olho nosso: ai sim a roca aparece, e a conta muda
    const espia = tropa[0]!;
    const vista: GameState = { ...roca, unidades: { ...roca.unidades, porId: { ...roca.unidades.porId, [espia]: { ...roca.unidades.porId[espia]!, gx: longe.gx + 1, gy: longe.gy + 4 } } } };
    v.sincronizar(vista);
    expect(v.recursos.get(chave)?.tipo).toBe('corn');
    expect(previa(vista, m, v)).toMatchObject({ cabe: false, motivo: 'roca' });
    // partida aberta agora: o que o lado ja descobriu vale como o save conta
    expect(ver(roca).recursos.has(chave)).toBe(true);
  });

  it('sobre terra que ninguem viu a tela nao promete nem recusa: avisa', () => {
    // ninguem andou por la: o mapa inteiro fora da vila e desconhecido
    const p = previa(base, casos[0]![1])!;
    expect(p).toMatchObject({ cabe: true, motivo: null, incerto: true });
    expect(linhasDaPrevia(p).recusa).not.toBe('');
    const [largura, altura] = [gameData.mapa.largura, gameData.mapa.altura];
    const v = ver(base);
    // nem agua nem serra desconhecidas saem no aviso
    let provadas = 0;
    for (let gy = 2; gy < altura - 6; gy += 5) for (let gx = 2; gx < largura - 6; gx += 5) {
      const lote = [0, 1, 2].flatMap((dx) => [0, 1, 2, 3].map((dy) => v.conheco(gx + dx, gy + dy)));
      if (lote.some(Boolean)) continue;
      expect(previa(base, mao({ modo: 'predio', predioAtivo: 'bakery' }, { gx, gy }), v)).toMatchObject({ cabe: true, incerto: true, motivo: null });
      provadas += 1;
    }
    expect(provadas).toBeGreaterThan(20);
  });

  it('a regra recusa pelo que ninguem viu, e o aviso nao diz o que e', () => {
    const s = comCasa(passado);
    const c: Command = { type: 'PlaceBlueprint', buildingId: 'bakery', ...longe };
    const pedidos = criarPedidos();
    pedidos.pedir(c, s.tick);
    expect(reciboDoComando(s, ver(s), c)?.lote?.cabe).toBe(true);
    const depois = step(s, [c]);
    expect(depois.events).toContainEqual(expect.objectContaining({ type: 'command-rejected', motivo: 'sobreposicao' }));
    const r = pedidos.ouvir(depois, ver(depois))!;
    expect(r.motivo).toBeNull();
    expect(textoDaRecusaNoChao(r)).not.toMatch(/pr[eé]dio|casa|porta|rua|ro[cç]a|bando/i);
  });

  it('a fileira arrastada sobre a casa que ninguem viu nao desvia dela', () => {
    const mira = { tile: { gx: longe.gx + 1, gy: longe.gy + 1 }, de: { x: 0, y: 0 }, ate: { x: 90, y: 0 } };
    const de = (s: GameState): ReturnType<typeof fileiraDaMira> => fileiraDaMira(ver(s).conhecido.ler(s), tropa, mira, null, gameData);
    expect(de(comCasa(passado))).toEqual(de(passado));
  });

  it('o mato de onde ninguem foi nao vai para a placa: o recorte dele contaria o terreno', () => {
    const beira = naVila(50.5, 38.5);
    const t = abrirTela(0, beira.gx, beira.gy, 80);
    const copiasDeMato = (): { dentro: number; fora: number } => {
      let plantas: Fileiras | null = null;
      t.cena.traverse((o) => { plantas ??= (o.userData['copias'] as Fileiras | undefined) ?? null; });
      const f = plantas as unknown as Fileiras; const conta = { dentro: 0, fora: 0 };
      f.dados.forEach((d, m) => { for (let i = 0; i < f.quantas[m]!; i += 1) conta[t.visao.conheco(d[i * f.passo]!, d[i * f.passo + 2]!) ? 'dentro' : 'fora'] += 1; });
      return conta;
    };
    t.passo(base); t.quadro();
    const antes = copiasDeMato();
    expect(antes.fora).toBe(0); expect(antes.dentro).toBeGreaterThan(100);
    // descoberto o mapa, o mato que faltava nasce
    t.passo({ ...passado, tick: base.tick + 1 }); t.quadro();
    expect(copiasDeMato().dentro).toBeGreaterThan(antes.dentro * 1.5);
  });

  it('o estado conhecido e o proprio estado quando nada esta escondido, e guarda as listas entre passos', () => {
    const { descoberto: _nevoa, ...semNevoa } = base;
    const aberto = semNevoa as GameState;
    const c = ver(aberto).conhecido.ler(aberto);
    expect(c.predios).toBe(aberto.predios);
    expect(c.unidades).toBe(aberto.unidades);
    const s1 = comCasa(passado); const s2: GameState = { ...s1, tick: s1.tick + 1 };
    const v = ver(s1);
    const ordem = v.conhecido.ler(s1).predios.ordem;
    expect(ordem).not.toContain('oculta');
    v.sincronizar(s2);
    expect(v.conhecido.ler(s2).predios.ordem).toBe(ordem);
  });
});

describe('K-TELA-SIGILO-E-ALIADOS a marca que dura a marcha', () => {
  const noMeio = { gx: longe.gx + 1, gy: longe.gy };
  const bodoqueiros = base.unidades.ordem.filter((id) => { const u = base.unidades.porId[id]!; return u.lado === 0 && u.tipo === 'bowman'; });
  /** O clique direito em `noMeio` e um passo de regra: o que saiu da mao e o que fica marcado no chao. */
  const mandar = (s: GameState, ids: readonly string[], formacao = {}): { comandos: readonly Command[]; marca: unknown; crua: unknown } => {
    const { comandos } = ordemDoBotaoDireito(s, gameData, 0, ids, noMeio, [], formacao);
    const c = comandos[0]!;
    if (c.type !== 'MoveUnits') throw new Error('o clique devia ser marcha');
    const desvios = guardarDesvio(SEM_DESVIO, s, ver(s), c, noMeio);
    const depois = step(s, [...comandos]);
    return { comandos, marca: lutaDoBando(depois, ids, ver(depois), desvios).destinos, crua: lutaDoBando(depois, ids, ver(depois), SEM_DESVIO).destinos };
  };
  const ordens: readonly (readonly [string, readonly string[], object])[] = [
    ['clique simples', tropa, {}], ['frente arrastada', tropa, { direcao: 4, colunas: 3 }], ['dois bandos', [...tropa, ...bodoqueiros], {}],
  ];
  it.each(ordens)('%s: a mesma marca com e sem a casa que ninguem viu', (_nome, ids, formacao) => {
    const sem = mandar(passado, ids, formacao); const com = mandar(comCasa(passado), ids, formacao);
    expect(sem.marca).toHaveLength(ids.length > tropa.length ? 2 : 1);
    expect(sem.marca).toEqual(sem.crua);
    // a regra desviou para a porta, e continua desviando: o que nao pode e a marca contar
    expect(com.crua).not.toEqual(sem.crua);
    expect(com.comandos).not.toEqual(sem.comandos);
    expect(com.marca).toEqual(sem.marca);
  });

  it('a casa apareceu: a marca passa ao lugar da regra; sem casa no tile, nada se guarda', () => {
    const s = comCasa(passado);
    const c = ordemDoBotaoDireito(s, gameData, 0, tropa, noMeio, []).comandos[0]! as Extract<Command, { type: 'MoveUnits' }>;
    const desvios = guardarDesvio(SEM_DESVIO, s, ver(s), c, noMeio);
    expect(desvios.size).toBe(tropa.length);
    const depois = step(s, [c]);
    expect(lutaDoBando(depois, tropa, { unidade: () => true, predio: () => true }, desvios).destinos).toEqual(lutaDoBando(depois, tropa, ver(depois), SEM_DESVIO).destinos);
    expect(guardarDesvio(SEM_DESVIO, passado, ver(passado), { ...c, destino: noMeio }, noMeio)).toBe(SEM_DESVIO);
    const aVista = { ...ver(s), predio: () => true } as VisaoLocal;
    expect(guardarDesvio(SEM_DESVIO, s, aVista, c, noMeio)).toBe(SEM_DESVIO);
  });

  it('outra ordem saiu: ate a regra aplicar a nova, a marca da velha nao pula para a porta', () => {
    const s = comCasa(passado);
    const primeira = ordemDoBotaoDireito(s, gameData, 0, tropa, noMeio, []).comandos[0]! as Extract<Command, { type: 'MoveUnits' }>;
    const guardados = guardarDesvio(SEM_DESVIO, s, ver(s), primeira, noMeio);
    const marchando = step(s, [primeira]);
    const marca = (e: GameState, d: typeof guardados): unknown => lutaDoBando(e, tropa, ver(e), d).destinos;
    const lider = marchando.unidades.porId[tropa[0]!]!;
    const segunda = { type: 'MoveUnits', unidades: tropa, destino: { gx: lider.gx, gy: lider.gy + 3 } } as const;
    const agora = guardarDesvio(guardados, marchando, ver(marchando), segunda, segunda.destino);
    expect(marca(marchando, agora)).toEqual(marca(marchando, guardados));
    expect(marca(marchando, agora)).not.toEqual(marca(marchando, SEM_DESVIO));
    const aplicada = step(marchando, [segunda]);
    expect(marca(aplicada, agora)).toEqual([{ ...segunda.destino, direcao: expect.any(Number) as number }]);
    expect(marca(aplicada, agora)).toEqual(marca(aplicada, SEM_DESVIO));
  });
});

describe('K-TELA-SIGILO-E-ALIADOS o que se ouve e o que voa', () => {
  // a vila do lado 0 trabalha; o lado 1 ja andou por ela inteira, mas nao tem ninguem por perto
  const tudo = base.descoberto!['0']!.map(() => -1);
  let s: GameState = { ...base, descoberto: { ...base.descoberto, 0: tudo, 1: tudo } };
  const passos: GameState[] = [s];
  for (let i = 0; i < 200; i += 1) { s = step(s, []); passos.push(s); }
  const dados = (tabelaDeSom as unknown as { trabalho: DadosDoTrabalho }).trabalho;

  it('o martelo da vila alheia nao soa para quem nao a ve', () => {
    let nossas = 0;
    const [dono, outro] = [criarVisaoLocal(0), criarVisaoLocal(1)];
    for (const e of passos) {
      dono.sincronizar(e); outro.sincronizar(e);
      const fontes = fontesDeTrabalho(e, dados);
      nossas += fontes.length;
      expect(fontesDeTrabalho(dono.conhecido.ler(e), dados)).toEqual(fontes);
      expect(fontesDeTrabalho(outro.conhecido.ler(e), dados)).toEqual([]);
    }
    expect(nossas).toBeGreaterThan(20);
  });

  it('nem fumaca, nem poeira, nem lasca nascem do que nao se ve', () => {
    const meio = naVila(35, 33);
    const nascidas = (lado: number): number => {
      const t = abrirTela(lado, meio.gx, meio.gy);
      for (const e of passos) { t.passo(e); t.quadro(); }
      return t.mundo.efeitos.particulas.nascidas;
    };
    expect(nascidas(0)).toBeGreaterThan(20);
    expect(nascidas(1)).toBe(0);
  });
});

describe('K-TELA-SIGILO-E-ALIADOS dois aliados e um inimigo', () => {
  const alvo = base.unidades.ordem.find((id) => base.unidades.porId[id]!.lado === 1)!;
  const perto = { gx: base.unidades.porId[tropa[0]!]!.gx, gy: base.unidades.porId[tropa[0]!]!.gy + 2 };
  const encostado: GameState = { ...base, unidades: { ...base.unidades, porId: { ...base.unidades.porId, [alvo]: { ...base.unidades.porId[alvo]!, ...perto } as Unidade } } };
  const aliados: GameState = { ...encostado, times: { 0: 0, 1: 0, 2: 1 } };
  const clicar = (s: GameState): readonly Command[] => ordemDoBotaoDireito(s, gameData, 0, tropa, perto, [alvo]).comandos;

  it('o clique direito ataca o inimigo e so marcha ate o aliado', () => {
    expect(clicar(encostado)).toMatchObject([{ type: 'AttackUnit', alvo }]);
    expect(clicar(aliados)).toMatchObject([{ type: 'MoveUnits' }]);
  });

  it('a casa do aliado tambem nao vira alvo', () => {
    const s = comCasa({ ...passado, times: { 0: 0, 1: 0 } });
    const vista: GameState = { ...s, unidades: { ...s.unidades, porId: { ...s.unidades.porId, [alvo]: { ...s.unidades.porId[alvo]!, gx: longe.gx + 1, gy: longe.gy + 4 } } } };
    const noChao = { gx: longe.gx + 1, gy: longe.gy + 1 };
    expect(ver(vista).predio('oculta')).toBe(true);
    expect(ordemDoBotaoDireito(vista, gameData, 0, tropa, noChao, []).comandos).toMatchObject([{ type: 'MoveUnits' }]);
  });

  it('o padre nao converte aliado', () => {
    const padre: Unidade = { ...base.unidades.porId[tropa[0]!]!, id: 'padre', tipo: 'priest' };
    const com = (s: GameState): GameState => ({ ...s, unidades: { ordem: [...s.unidades.ordem, 'padre'], porId: { ...s.unidades.porId, padre } } });
    expect(ordemDeConversao(com(encostado), gameData, 0, ['padre'], [alvo])).toEqual([{ type: 'ConvertUnit', padre: 'padre', alvo }]);
    expect(ordemDeConversao(com(aliados), gameData, 0, ['padre'], [alvo])).toEqual([]);
  });

  it('a vista conjunta mostra o que o aliado ve; a separada, so o que e nosso', () => {
    const longeDeNos: GameState = { ...base, times: { 0: 0, 1: 0 } };
    const deles = base.unidades.ordem.filter((id) => base.unidades.porId[id]!.lado === 1);
    const junta = ver(step(longeDeNos, []));
    const separada = ver(step({ ...longeDeNos, nevoaSeparada: true }, []));
    for (const id of deles) { expect(junta.unidade(id), id).toBe(true); expect(separada.unidade(id), id).toBe(false); }
  });
});
