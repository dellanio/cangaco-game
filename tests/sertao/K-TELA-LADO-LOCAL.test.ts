// K-TELA-LADO-LOCAL — quem abre a partida pelo lado 1 le os avisos da propria vila, e nenhum da outra.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import configDoJornal from '../../data/jornal.json';
import tabelaDeSom from '../../data/som.json';
import tema from '../../data/theme-sertao.json';
import { pedidosDoTick } from '../../src/render/som';
import type { TabelaDeSom } from '../../src/render/som';
import { gameData } from '../../src/sim/data';
import { alertasDoEstado } from '../../src/sim/selectors';
import type { GameEvent, GameState, PredioCompleto } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { criarRecorte } from '../../src/three/sertao/recorte';
import { criarPedidos } from '../../src/three/sertao/sinais/previa';
import { obrasNoArrasto } from '../../src/ui/desfazer';
import { textoDaEncomendaCumprida } from '../../src/ui/encomenda';
import { noticiasDosEventos, prediosSemTrabalhador } from '../../src/ui/jornal';
import type { ConfigDoJornal, TextoDaNoticia } from '../../src/ui/jornal';
import { condicaoCumprida } from '../../src/ui/partida-guiada';

const base = step(criarRecorte(7), []);
/** A mesma vila com o dono trocado: o que era do 0 passa a ser do 1. */
const trocada: GameState = {
  ...base,
  predios: { ...base.predios, porId: Object.fromEntries(Object.entries(base.predios.porId).map(([id, p]) => [id, { ...p, lado: 1 - p.lado }])) },
  unidades: { ...base.unidades, porId: Object.fromEntries(Object.entries(base.unidades.porId).map(([id, u]) => [id, { ...u, lado: 1 - u.lado }])) },
};
const padaria = (s: GameState): PredioCompleto => s.predios.ordem.map((id) => s.predios.porId[id]!).find((p) => p.tipo === 'bakery') as PredioCompleto;
const noticias = tema.jornal.noticias as Readonly<Record<string, TextoDaNoticia>>;
const config = configDoJornal as unknown as ConfigDoJornal;
const tabela = tabelaDeSom as unknown as TabelaDeSom;

describe('K-TELA-LADO-LOCAL', () => {
  it('o predio parado do lado 1 avisa o lado 1, e so ele', () => {
    const vaga = { ...padaria(trocada), ocupante: null };
    const s = { ...trocada, predios: { ...trocada.predios, porId: { ...trocada.predios.porId, [vaga.id]: vaga } } };
    const de = (lado: number): string[] => alertasDoEstado(s, undefined, lado).map((a) => a.predio);
    expect(de(1)).toContain(vaga.id);
    expect(de(0)).not.toContain(vaga.id);
  });

  it('o jornal conta a fome e a casa vazia de quem le', () => {
    const fome: GameEvent = { type: 'troop-hungry', lado: 1, unidades: 3 };
    expect(noticiasDosEventos([fome], 10, config, noticias, 1)).toHaveLength(1);
    expect(noticiasDosEventos([fome], 10, config, noticias, 0)).toHaveLength(0);
    expect(noticiasDosEventos([fome], 10, config, noticias)).toHaveLength(0);
    // sem gente e sem as tarefas dela: vaga reservada nao e vaga
    const sozinha: GameState = { ...trocada, unidades: { porId: {}, ordem: [] }, jobs: { ...trocada.jobs, tarefas: { ...trocada.jobs.tarefas, porId: {}, ordem: [] } }, predios: { ...trocada.predios, porId: Object.fromEntries(Object.entries(trocada.predios.porId).map(([id, p]) => [id, p.estado === 'completo' ? { ...p, ocupante: null } : p])) } };
    const depois = (lado: number): readonly string[] => {
      const { memoria } = prediosSemTrabalhador(sozinha, { desde: {}, avisados: [] }, 10, lado);
      return prediosSemTrabalhador({ ...sozinha, tick: sozinha.tick + 50 }, memoria, 10, lado).novos;
    };
    expect(depois(1)).toContain(padaria(sozinha).id);
    expect(depois(0)).toEqual([]);
  });

  it('a encomenda, o desfazer e os passos guiados sao os do lado da pagina', () => {
    const p = padaria(trocada);
    const cumprida: GameState = { ...trocada, events: [{ type: 'production-order-completed', predio: p.id }] };
    expect(textoDaEncomendaCumprida(cumprida, '{predio}', (t) => t, 1)).toBe('bakery');
    expect(textoDaEncomendaCumprida(cumprida, '{predio}', (t) => t, 0)).toBeNull();
    const obra = trocada.predios.ordem.map((id) => trocada.predios.porId[id]!).find((q) => q.estado !== 'completo')!;
    const tiles = [{ gx: obra.gx, gy: obra.gy }];
    expect(obrasNoArrasto(trocada, tiles, gameData, 1)).toEqual([obra.id]);
    expect(obrasNoArrasto(trocada, tiles, gameData, 0)).toEqual([]);
    const condicao = { tipo: 'completo', predio: 'bakery' } as const;
    expect([0, 1].map((lado) => condicaoCumprida(condicao, trocada, gameData, lado))).toEqual([false, true]);
  });

  it('a fome soa para o dono da tropa, e o fim da partida soa como o fim de quem ouve', () => {
    const fome: GameState = { ...trocada, events: [{ type: 'troop-hungry', lado: 1, unidades: 2 }] };
    const ids = (s: GameState, lado: number): string[] => pedidosDoTick(s, trocada, tabela, 0, lado).map((p) => p.id);
    expect(ids(fome, 1)).toHaveLength(1);
    expect(ids(fome, 0)).toHaveLength(0);
    // o lado 0 perdeu tudo: a mesma partida acaba em derrota para um e em vitoria para o outro
    const s0 = { ...base, ladosHumanos: [0, 1], unidades: { porId: Object.fromEntries(Object.entries(base.unidades.porId).filter(([, u]) => u.lado === 1)), ordem: base.unidades.ordem.filter((id) => base.unidades.porId[id]!.lado === 1) }, predios: { porId: {}, ordem: [] } } as GameState;
    const fim: GameState = { ...s0, partida: { fim: 'derrota', tick: s0.tick }, events: [{ type: 'match-ended', fim: 'derrota' }] };
    expect(ids(fim, 0)).not.toEqual(ids(fim, 1));
  });

  it('a recusa so e desta pagina se o comando saiu dela ha pouco', () => {
    const recusa = { type: 'command-rejected', command: 'MoveUnits', motivo: 'sem-caminho' } as unknown as GameEvent;
    const pedidos = criarPedidos(1);
    expect(pedidos.minha(recusa, 5)).toBe(false);
    pedidos.pedir({ type: 'MoveUnits', unidades: ['u'], destino: { gx: 1, gy: 1 } }, 5);
    expect(pedidos.minha(recusa, 6)).toBe(true);
    expect(pedidos.minha(recusa, 7)).toBe(false);
    pedidos.reiniciar();
    expect(pedidos.minha(recusa, 6)).toBe(false);
  });

  it('nenhum modulo da tela le o jogador 1 a nao ser como valor padrao', () => {
    const arquivos = (pasta: string): string[] => readdirSync(pasta, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? arquivos(join(pasta, d.name)) : d.name.endsWith('.ts') ? [join(pasta, d.name)] : []));
    const soltos: string[] = [];
    for (const arquivo of [...arquivos('src/ui'), ...arquivos('src/three/sertao')]) {
      readFileSync(arquivo, 'utf8').split(/\r?\n/).forEach((linha, i) => {
        if (!linha.includes('LADO_DO_JOGADOR') || /^\s*(import|export) |^\s*(\*|\/\/|\/\*)/.test(linha) && !linha.includes('= LADO_DO_JOGADOR')) return;
        if (!/(: number)? = LADO_DO_JOGADOR|\?\? LADO_DO_JOGADOR/.test(linha)) soltos.push(`${arquivo}:${i + 1} ${linha.trim()}`);
      });
    }
    expect(soltos).toEqual([]);
  });
});
