// K-ENTREGA-PLACAR — o verificador reprova o que nao esta provado. Um teste por fraude possivel.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACEITES, confere, conferirPlacar, conjuntosEsperados, COMANDOS_DO_FECHAMENTO, ITENS_DE_BATALHA, motivoDaExecucao, TOTAIS } from '../../tools/sertao/placar-regra.mjs';
import type { Caso, Contexto, Execucao, Fechamento, Placar } from '../../tools/sertao/placar-regra.mjs';

const ESTADO = { camera: { gx: 24, gy: 30, pxPorCelula: 44 }, lado: 0, semente: 7, tick: 1200, clima: 'seca', resolucao: [1920, 1080] };
const caso: Caso = {
  id: 'CASO', comando: ['node', 'x.js'], entradas: ['src/three/sertao'], testes: ['tests/x.test.ts'],
  provas: [
    { id: 'prancha', tipo: 'imagem', arquivo: 'test-output/prancha.jpg', estado: ESTADO },
    { id: 'medida', tipo: 'json', arquivo: 'test-output/medida.json', exige: [{ campo: 'rtx.fps', min: 60 }] },
  ],
};
const execucao: Execucao = {
  caso: 'CASO', saida: 0, commit: 'aaa', hashDasEntradas: 'h1', testes: [{ arquivo: 'tests/x.test.ts', passaram: 3, falharam: 0, pulados: 0 }],
  provas: [
    { id: 'prancha', caminho: 'ev/prancha.jpg', sha256: 'p1', observado: ESTADO },
    { id: 'medida', caminho: 'ev/medida.json', sha256: 'm1' },
  ],
};
const arquivos: Record<string, { bytes: number; sha256: string; json(): unknown }> = {
  'ev/prancha.jpg': { bytes: 900, sha256: 'p1', json: () => null },
  'ev/medida.json': { bytes: 40, sha256: 'm1', json: () => ({ rtx: { fps: 61 } }) },
};
function contexto(troca: Partial<Contexto> = {}): Contexto {
  return { ler: (c) => arquivos[c] ?? null, ehAncestral: (s) => s === 'aaa', hashDasEntradas: () => 'h1', head: 'bbb', arvoreLimpa: true, ...troca };
}
const esperados = { fases: ['f1', 'f2'] };
const provado = [{ caso: 'CASO', prova: 'prancha', onde: 'linha 1' }];
const linhas = { fases: [{ id: 'f1', provas: provado }, { id: 'f2', provas: provado }] };
const fechamento: Fechamento = { commit: 'bbb', arvoreLimpa: true, comandos: COMANDOS_DO_FECHAMENTO.map((comando) => ({ comando, saida: 0 })) };
function conferir(troca: { placar?: Partial<Placar>; fechamento?: Fechamento | null; contexto?: Partial<Contexto> } = {}) {
  const r = conferirPlacar({
    placar: { execucoes: [execucao], linhas, ...troca.placar }, casos: [caso], esperados,
    fechamento: troca.fechamento === undefined ? fechamento : troca.fechamento, contexto: contexto(troca.contexto),
  });
  // o total de 10 fases e conferido noutro teste; aqui o conjunto e de mentira
  return { ...r, erros: r.erros.filter((e) => !e.includes('a meta pede')) };
}

describe('K-ENTREGA-PLACAR — o que vale', () => {
  it('com tudo provado, nao ha erro nem falta', () => {
    expect(conferir()).toMatchObject({ erros: [], faltas: [], grupos: { fases: { cumpridos: ['f1', 'f2'], total: 2 } } });
  });
  it('os conjuntos saem dos dados do jogo, com os totais da meta', () => {
    const ler = (c: string): unknown => JSON.parse(readFileSync(c, 'utf8'));
    const fases = readdirSync('data/campanha').filter((n) => n.startsWith('fase-')).map((n) => ler(`data/campanha/${n}`));
    const c = conjuntosEsperados({ buildings: ler('data/buildings.json'), units: ler('data/units.json'), economy: ler('data/economy.json'), fases });
    for (const [grupo, total] of Object.entries(TOTAIS)) expect(new Set(c[grupo]).size, grupo).toBe(total);
    expect(c.batalha).toEqual(ITENS_DE_BATALHA);
    expect(Object.keys(ACEITES)).toEqual(['B0', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8']);
  });
  it('o placar versionado tem uma linha para cada id, sem sobra', () => {
    const placar = JSON.parse(readFileSync('docs/propostas/placar-reconstrucao.json', 'utf8')) as Placar;
    const ler = (c: string): unknown => JSON.parse(readFileSync(c, 'utf8'));
    const fases = readdirSync('data/campanha').filter((n) => n.startsWith('fase-')).map((n) => ler(`data/campanha/${n}`));
    const c = conjuntosEsperados({ buildings: ler('data/buildings.json'), units: ler('data/units.json'), economy: ler('data/economy.json'), fases });
    for (const [grupo, ids] of Object.entries(c)) expect((placar.linhas[grupo] ?? []).map((l) => l.id).sort(), grupo).toEqual([...ids].sort());
  });
});

describe('K-ENTREGA-PLACAR — o que reprova', () => {
  it('id ausente', () => { expect(conferir({ placar: { linhas: { fases: [linhas.fases[0]!] } } }).erros).toEqual(['fases: falta a linha f2']); });
  it('id repetido nao cobre o outro', () => {
    const r = conferir({ placar: { linhas: { fases: [linhas.fases[0]!, linhas.fases[0]!] } } });
    expect(r.erros).toEqual(['fases: f1 esta repetido', 'fases: falta a linha f2']);
  });
  it('id inventado', () => {
    expect(conferir({ placar: { linhas: { fases: [...linhas.fases, { id: 'f3', provas: provado }] } } }).erros).toEqual(['fases: f3 nao existe no jogo']);
  });
  it('linha sem prova, ou que nao diz onde o id aparece', () => {
    const r = conferir({ placar: { linhas: { fases: [{ id: 'f1' }, { id: 'f2', provas: [{ caso: 'CASO', prova: 'prancha' }] }] } } });
    expect(r.faltas).toEqual(['fases/f1: sem prova', 'fases/f2: CASO: nao diz onde f2 aparece']);
  });

  const reprova = (e: Partial<Execucao>, c: Partial<Contexto> = {}, k: Partial<Caso> = {}): string | null =>
    motivoDaExecucao({ ...execucao, ...e }, { ...caso, ...k }, contexto(c));
  it('teste que nao rodou', () => {
    expect(reprova({ testes: [] })).toBe('o teste tests/x.test.ts nao rodou');
    expect(reprova({ testes: [{ arquivo: 'tests/x.test.ts', passaram: 0, falharam: 0, pulados: 3 }] })).toBe('o teste tests/x.test.ts nao rodou');
    expect(reprova({ testes: [{ arquivo: 'tests/x.test.ts', passaram: 2, falharam: 0, pulados: 1 }] })).toBe('o teste tests/x.test.ts falhou ou foi pulado');
  });
  it('arquivo de prova vazio ou sumido', () => {
    expect(reprova({}, { ler: () => ({ bytes: 0, sha256: 'p1', json: () => null }) })).toContain('esta vazio');
    expect(reprova({}, { ler: () => null })).toContain('nao existe');
  });
  it('hash trocado', () => { expect(reprova({}, { ler: () => ({ bytes: 9, sha256: 'outro', json: () => null }) })).toContain('nao e o registrado'); });
  it('imagem de outro estado, ou de um estado que o jogo nao confirmou', () => {
    const [prancha, medida] = execucao.provas!;
    expect(reprova({ provas: [{ ...prancha!, observado: { ...ESTADO, tick: 1201 } }, medida!] })).toBe('prova prancha: o estado observado nao e o declarado');
    const { observado: _o, ...semEstado } = prancha!;
    expect(reprova({ provas: [semEstado, medida!] })).toBe('prova prancha: sem estado observado');
    expect(reprova({}, {}, { provas: [{ ...caso.provas[0]!, estado: { camera: ESTADO.camera } }, caso.provas[1]!] })).toContain('nao declarou lado, semente, tick, clima, resolucao');
  });
  it('estado declarado por lista: so vale o que esta nela', () => {
    expect(confere({ clima: { umDe: ['seca', 'inverno'] } }, { clima: 'inverno' })).toBe(true);
    for (const visto of ['transicao', '', null, undefined, 1]) expect(confere({ clima: { umDe: ['seca', 'inverno'] } }, { clima: visto }), String(visto)).toBe(false);
    expect(confere({ clima: { umDe: [] } }, { clima: 'seca' })).toBe(false);
    expect(confere({ clima: { umDe: 'seca' } }, { clima: 'seca' })).toBe(false);
  });
  it('resultado antigo usado como atual', () => {
    expect(reprova({}, { hashDasEntradas: () => 'h2' })).toBe('resultado antigo: as entradas mudaram depois da rodada');
    expect(reprova({ commit: 'zzz' })).toContain('nao e ancestral do HEAD');
  });
  it('saida diferente de zero e medida fora do limite', () => {
    expect(reprova({ saida: 1 })).toBe('saiu com codigo 1');
    expect(reprova({}, { ler: (c) => (c === 'ev/medida.json' ? { ...arquivos[c]!, json: () => ({ rtx: { fps: 59.9 } }) } : arquivos[c] ?? null) })).toContain('rtx.fps = 59.9');
    expect(reprova({}, { ler: (c) => (c === 'ev/medida.json' ? { ...arquivos[c]!, json: () => ({}) } : arquivos[c] ?? null) })).toContain('rtx.fps');
  });
  it('fechamento de outro commit, com a arvore suja, incompleto ou vermelho', () => {
    expect(conferir({ fechamento: null }).faltas[0]).toContain('sem o registro');
    expect(conferir({ fechamento: { ...fechamento, commit: 'aaa' } }).faltas[0]).toContain('o HEAD e outro');
    expect(conferir({ contexto: { arvoreLimpa: false } }).faltas).toEqual(['fechamento: a arvore nao esta limpa']);
    expect(conferir({ fechamento: { ...fechamento, comandos: fechamento.comandos.slice(1) } }).faltas[0]).toContain('nao rodou: npm run verify');
    expect(conferir({ fechamento: { ...fechamento, comandos: fechamento.comandos.map((c, i) => (i === 2 ? { ...c, saida: 1 } : c)) } }).faltas[0]).toContain('saiu com codigo 1');
  });
});

describe('K-ENTREGA-PLACAR — o mesmo commit, o mesmo hash nas duas maquinas', () => {
  it('todo texto das entradas ou e normalizado pelo placar, ou fica com LF no checkout', () => {
    const regra = /const TEXTO = \/(.+)\/;/.exec(readFileSync('tools/sertao/arquivos.mjs', 'utf8'));
    const normalizado = new RegExp(regra![1]!);
    const { casos } = JSON.parse(readFileSync('tools/sertao/casos.json', 'utf8')) as { casos: Caso[] };
    const entradas = [...new Set(casos.flatMap((c) => c.entradas))];
    // `i/lf`: o git guarda como texto com LF. `eol=lf`: o checkout do Windows nao o troca por CRLF
    const linhasDoGit = execFileSync('git', ['ls-files', '--eol', '--', ...entradas], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter((l) => l.startsWith('i/lf'));
    expect(linhasDoGit.length).toBeGreaterThan(1000);
    expect(linhasDoGit.filter((l) => !normalizado.test(l.split('\t')[1]!) && !/eol=lf/.test(l.split('\t')[0]!)).map((l) => l.split('\t')[1])).toEqual([]);
  }, 60_000);
});
