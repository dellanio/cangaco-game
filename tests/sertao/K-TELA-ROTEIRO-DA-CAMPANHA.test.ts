/**
 * K-TELA-ROTEIRO-DA-CAMPANHA (BUILD_PLAN.md, B7) — o que a campanha diz e mostra: falas dos marcos, objetivos com andamento, motivo da
 * derrota e a cena final. A caixa, o canto e os botoes sao provados na pagina (`tools/shots/K-TELA-ROTEIRO-DA-CAMPANHA.js`).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import roteiro from '../../data/roteiro-da-campanha.json';
import manifesto from '../../public/sertao-novo/manifesto.json';
import { objetivoEmTexto, resumoDasFases } from '../../src/campanha';
import { DESFECHO, falasDoPasso, falasJaDitas, motivoEmTexto, objetivosNaTela, personagem, roteiroDaFase, segundosDaFala, tempoQueFalta } from '../../src/roteiro-da-campanha';
import type { RoteiroDaFase } from '../../src/roteiro-da-campanha';
import { classeDaUnidade } from '../../src/sim/condicao';
import type { GameData } from '../../src/sim/data/types';
import { criarFase, dadosDaFase, faseDaCampanha } from '../../src/sim/fase';
import { ehTransponivel } from '../../src/sim/mapa';
import { carregar, salvar } from '../../src/sim/save';
import type { EstadoDaFase, GameState } from '../../src/sim/state';
import { step } from '../../src/sim/tick';
import { bandoDoDesfecho, criarDesfecho, FASE_DO_DESFECHO, PARADA_DO_BANDO } from '../../src/three/sertao/desfecho';
import { montarPlacaDoLugar, PLACA_DO_LUGAR_MS } from '../../src/three/sertao/interface/etiqueta';
import { textoDoFim } from '../../src/ui/fim-de-partida';
import { validarRoteiroDaCampanha } from '../../tools/data-rules.js';
import { gravarEvidencia } from '../helpers/evidence';

const IDS = resumoDasFases().map((f) => f.id);
const crua = (id: string): Record<string, unknown> => JSON.parse(readFileSync(`data/campanha/${id}.json`, 'utf8')) as Record<string, unknown>;
const cruas = Object.fromEntries(IDS.map((id) => [id, crua(id)]));
const doRoteiro = (id: string): RoteiroDaFase => roteiroDaFase(id) as RoteiroDaFase;
const comFase = (s: GameState, f: Partial<EstadoDaFase>): GameState => ({ ...s, fase: { ...(s.fase as EstadoDaFase), ...f } });
const semPredios = (s: GameState, sai: (lado: number, tipo: string) => boolean): GameState => {
  const ordem = s.predios.ordem.filter((id) => { const p = s.predios.porId[id]; return p !== undefined && !sai(p.lado, p.tipo); });
  return { ...s, predios: { porId: Object.fromEntries(ordem.map((id) => [id, s.predios.porId[id]])), ordem } } as GameState;
};
const semUnidades = (s: GameState, sai: (lado: number, tipo: string) => boolean): GameState => {
  const ordem = s.unidades.ordem.filter((id) => { const u = s.unidades.porId[id]; return u !== undefined && !sai(u.lado, u.tipo); });
  return { ...s, unidades: { porId: Object.fromEntries(ordem.map((id) => [id, s.unidades.porId[id]])), ordem } } as GameState;
};
const semTropa = (s: GameState, dados: GameData, lado: number): GameState => semUnidades(s, (l, t) => l === lado && classeDaUnidade(t, dados) === 'militar');
const linhas = (s: GameState, dados: GameData): readonly { texto: string; andamento: string | null; feito: boolean }[] => objetivosNaTela(s, dados)?.linhas ?? [];

describe('K-TELA-ROTEIRO-DA-CAMPANHA', () => {
  it('aceite 1: o roteiro bate com as dez fases, e o validador recusa o que nao bate', () => {
    expect(IDS).toHaveLength(10);
    expect(validarRoteiroDaCampanha(cruas, roteiro)).toEqual([]);
    const quebrar = (mudar: (r: typeof roteiro) => void): string[] => { const r = structuredClone(roteiro); mudar(r); return validarRoteiroDaCampanha(cruas, r) as string[]; };
    const f1 = 'fase-01-pianco';
    expect(quebrar((r) => { (r.fases[f1].abertura[0] as { quem: string }).quem = 'lampiao'; }).join()).toContain('nao e personagem');
    expect(quebrar((r) => { delete (r.fases[f1].marcos as Record<string, unknown>)['quartel-caiu']; }).join()).toContain("o marco 'quartel-caiu' nao tem fala");
    expect(quebrar((r) => { (r.fases[f1].marcos as Record<string, unknown>)['inventado'] = [{ quem: 'severino', texto: 'Oi.' }]; }).join()).toContain("nao tem o marco 'inventado'");
    expect(quebrar((r) => { r.fases['fase-10-cabedelo'].objetivos.pop(); }).join()).toContain('um texto por objetivo');
    expect(quebrar((r) => { (r.fases[f1].lugares[0] as { gx: number }).gx = 999; }).join()).toContain('fora do mapa');
    expect(quebrar((r) => { (r.fases[f1].fecho[0] as { texto: string }).texto = 'a'.repeat(131); }).join()).toContain('1 a 130 letras');
    expect(quebrar((r) => { delete (r.fases['fase-10-cabedelo'] as { prazo?: string }).prazo; }).join()).toContain('prazo');
  });

  it('aceite 3: a fala sai do marco do passo, e fica o tempo de ler', () => {
    const id = 'fase-10-cabedelo';
    const s = criarFase(id, dadosDaFase(id));
    expect(falasDoPasso(s)).toEqual([]);
    const comMarcos: GameState = { ...s, events: [{ type: 'phase-milestone', marco: 'embarque-perto' }, { type: 'phase-milestone', marco: 'forte-a-vista' }] };
    expect(falasDoPasso(comMarcos)).toEqual([...(doRoteiro(id).marcos['embarque-perto'] ?? []), ...(doRoteiro(id).marcos['forte-a-vista'] ?? [])]);
    const [curta, longa] = [{ quem: 'severino', texto: 'Oi.' }, { quem: 'severino', texto: 'a'.repeat(130) }];
    expect(segundosDaFala(longa)).toBeGreaterThan(segundosDaFala(curta));
    expect(segundosDaFala(curta)).toBeGreaterThanOrEqual(3);
  });

  it('aceite 4: reler traz a abertura e o que ja foi dito, na ordem, tambem depois de salvar e carregar', () => {
    const id = 'fase-09-joao-pessoa';
    const dados = dadosDaFase(id);
    let s = criarFase(id, dados);
    expect(falasJaDitas(s)).toEqual(doRoteiro(id).abertura);
    const naHora: string[] = [];
    for (let i = 0; i < 520; i++) { s = step(s, [], dados); naHora.push(...falasDoPasso(s).map((f) => f.texto)); }
    expect(naHora.length).toBeGreaterThanOrEqual(2);
    const lido = carregar(salvar(s, dados), dados);
    expect(falasJaDitas(lido).map((f) => f.texto)).toEqual([...doRoteiro(id).abertura.map((f) => f.texto), ...naHora]);
  });

  it('aceite 5: cada objetivo mostra o andamento e e marcado quando cumprido', () => {
    const fase = (id: string): { s: GameState; dados: GameData } => { const dados = dadosDaFase(id); return { s: criarFase(id, dados), dados }; };
    for (const id of IDS) {
      const { s, dados } = fase(id);
      const o = objetivosNaTela(s, dados);
      expect(o?.linhas.map((l) => l.feito), id).toEqual(faseDaCampanha(id, dados).objetivos.vitoria.map(() => false));
      expect(o?.linhas.every((l) => l.texto !== ''), id).toBe(true);
      for (const l of o?.lugares ?? []) expect(l.gx < dados.mapa.largura && l.gy < dados.mapa.altura, `${id} ${l.nome}`).toBe(true);
    }
    // Cabedelo: um objetivo cumprido nao cumpre o outro
    const cabedelo = fase('fase-10-cabedelo');
    const semAncoradouro = semPredios(cabedelo.s, (l, t) => l === 1 && t === 'storehouse');
    expect(linhas(cabedelo.s, cabedelo.dados)[0]?.andamento).toBe('caíram 0 de 3 prédios');
    expect(linhas(semAncoradouro, cabedelo.dados).map((l) => l.feito)).toEqual([false, true]);
    // o prazo conta para tras e aperta no ultimo quinto
    const prazo = faseDaCampanha('fase-10-cabedelo', cabedelo.dados).objetivos.derrota.find((o) => o.tipo === 'prazo')?.ticks ?? 0;
    expect(objetivosNaTela(cabedelo.s, cabedelo.dados)?.prazo).toEqual({ texto: `O navio larga em ${tempoQueFalta(prazo, cabedelo.dados.tempo.tickMs)}`, aperta: false });
    expect(objetivosNaTela({ ...cabedelo.s, tick: prazo - Math.floor(prazo / 5) + 1 }, cabedelo.dados)?.prazo?.aperta).toBe(true);
    // Boqueirao conta ondas; Campina Grande, o tempo de feira de pe; Itabaiana, a prisao
    const boqueirao = fase('fase-04-boqueirao');
    expect(linhas(comFase(boqueirao.s, { ondasDisparadas: 2 }), boqueirao.dados)[0]?.andamento).toBe('2 de 6 já vieram');
    const feira = fase('fase-05-campina-grande');
    expect(linhas(feira.s, feira.dados)[0]?.andamento).toMatch(/^faltam \d+:\d\d$/);
    const itabaiana = fase('fase-07-itabaiana');
    expect(linhas(itabaiana.s, itabaiana.dados)[0]?.andamento).toBe(null);
    expect(linhas(comFase(itabaiana.s, { contagem: { v0: Math.floor(itabaiana.dados.campanha.captura.ticks / 2) } }), itabaiana.dados)[0]?.andamento).toMatch(/^prendendo: \d+%$/);
    // a tropa inimiga nunca e contada: seria dizer o que a nevoa esconde
    const capital = fase('fase-09-joao-pessoa');
    expect(linhas(capital.s, capital.dados).map((l) => l.andamento)).toEqual([null, 'caíram 0 de 4 prédios']);
    expect(objetivosNaTela(capital.s, capital.dados)?.proteger).toContain('Casa do Coronel');
  });

  it('aceite 6: cada derrota das dez fases diz o motivo dela', () => {
    const vistos: Record<string, string> = {};
    for (const id of IDS) {
      const dados = dadosDaFase(id);
      const s = criarFase(id, dados);
      expect(motivoEmTexto(s, dados), id).toBe(null);
      for (const o of faseDaCampanha(id, dados).objetivos.derrota) {
        const lado = o.lado ?? 0;
        const perdida = o.tipo === 'prazo' ? { ...s, tick: (s.fase?.inicio ?? 0) + (o.ticks ?? 0) }
          : o.tipo === 'fugir' ? comFase(s, { fuga: { momento: 'escapou', desde: 0, trecho: 0 } })
            : o.alvo === 'tropas' ? semTropa(s, dados, lado)
              : o.unidade !== undefined ? semUnidades(s, (l, t) => l === lado && t === o.unidade)
                : semPredios(s, (l, t) => l === lado && (o.predios ?? []).includes(t));
        const chave = `${id} ${o.tipo}${o.alvo === 'tropas' ? ' tropas' : ''}${o.unidade ?? ''}`;
        const texto = motivoEmTexto(perdida, dados);
        expect(texto, chave).not.toBe(null);
        vistos[chave] = texto ?? '';
        const noFim = textoDoFim({ ...perdida, partida: { fim: 'derrota', tick: 1 } }, undefined, { numero: 1, local: 'X', proxima: null, motivo: (e) => motivoEmTexto(e, dados) });
        expect(noFim?.descricao, chave).toBe(texto);
      }
    }
    expect(vistos['fase-07-itabaiana fugir']).toContain('escapou');
    expect(vistos['fase-10-cabedelo prazo']).toContain('navio');
    gravarEvidencia('K-TELA-ROTEIRO-DA-CAMPANHA', { derrotas: vistos });
  });

  it('aceite 7: os cinco personagens tem retrato proprio no manifesto', () => {
    const ids = ['severino', 'esperanca', 'januaria', 'vicente', 'antonio'];
    const doManifesto = (manifesto.recursos as readonly { grupo: string; nome: string; sha256?: string; arquivo: string }[]).filter((r) => r.grupo === 'retratos-da-campanha');
    expect(doManifesto.map((r) => r.nome).sort()).toEqual([...ids].sort());
    for (const id of ids) expect(personagem(id).retrato, id).toBe(id);
    expect(new Set(doManifesto.map((r) => readFileSync(`public/sertao-novo/${r.arquivo}`).toString('base64'))).size).toBe(ids.length);
  });

  it('aceite 8: Januaria entrega o titulo, e a volta a Pianco e uma vila que anda, sem nada em cima da agua', () => {
    const fecho = doRoteiro('fase-10-cabedelo').fecho;
    expect(fecho.some((f) => f.texto.includes('título'))).toBe(true);
    expect(fecho.find((f) => f.quem === 'januaria')?.texto).toContain('Tudo isso aqui foi o quê?');
    expect(DESFECHO[0]?.texto).toContain('Chove em Piancó');
    const dados = dadosDaFase(FASE_DO_DESFECHO);
    let s = criarDesfecho(dados);
    expect(s.fase).toBe(undefined);
    const lote = (id: string): { x: number; y: number }[] => {
      const p = s.predios.porId[id];
      const def = dados.predios.find((d) => d.id === p?.tipo);
      if (p === undefined || def === undefined) return [];
      const [largo = 0, fundo = 0] = def.tamanho;
      return Array.from({ length: largo * fundo }, (_, i) => ({ x: p.gx + (i % largo), y: p.gy + Math.floor(i / largo) }));
    };
    const celulas = s.predios.ordem.flatMap(lote).map((c) => `${c.x},${c.y}`);
    expect(new Set(celulas).size, 'lotes sem se cruzar').toBe(celulas.length);
    for (const chave of [...celulas, ...Object.keys(s.estradas)]) {
      const [gx = -1, gy = -1] = chave.split(',').map(Number);
      expect(ehTransponivel(gx, gy, dados), chave).toBe(true);
      expect(s.recursos[chave], `planta em cima de ${chave}`).toBe(undefined);
    }
    expect(celulas.filter((c) => s.estradas[c] !== undefined)).toEqual([]);
    const bando = bandoDoDesfecho(s);
    expect(bando).toHaveLength(7);
    const longe = (e: GameState): number => Math.max(...bando.map((id) => { const u = e.unidades.porId[id]; return u === undefined ? Infinity : Math.abs(u.gy - PARADA_DO_BANDO.gy); }));
    const antes = longe(s);
    s = step(s, [{ type: 'MoveUnits', unidades: bando, destino: PARADA_DO_BANDO, direcao: 0, colunas: 3 }], dados);
    expect(s.events.some((e) => e.type === 'command-rejected')).toBe(false);
    for (let i = 0; i < 200; i++) s = step(s, [], dados);
    expect(longe(s)).toBeLessThan(antes);
    expect(s.partida).toBe(undefined);
  });

  it('aceite 11: a placa do lugar fica o tempo de ler, troca com o lugar e sai com a partida', () => {
    const folha = (): Record<string, unknown> => ({ style: {}, dataset: {}, hidden: false, textContent: '', offsetWidth: 100, offsetHeight: 40, append: () => undefined, appendChild: (f: unknown) => f, setAttribute: () => undefined });
    vi.stubGlobal('document', { createElement: folha });
    try {
      const placa = montarPlacaDoLugar(folha() as unknown as HTMLElement);
      const onde = (x: number, z: number): { x: number; y: number } => ({ x: x * 10, y: z * 10 });
      expect(placa.nome).toBeNull();
      placa.fincar({ nome: 'Forte', gx: 4, gy: 5 }, 1000);
      placa.quadro(1000 + PLACA_DO_LUGAR_MS, onde);
      expect(placa.nome).toBe('Forte');
      placa.fincar({ nome: 'Ancoradouro', gx: 9, gy: 9 }, 5000);
      placa.quadro(1001 + PLACA_DO_LUGAR_MS, onde);
      expect(placa.nome).toBe('Ancoradouro');
      placa.quadro(5001 + PLACA_DO_LUGAR_MS, onde);
      expect(placa.nome).toBeNull();
      placa.fincar({ nome: 'Forte', gx: 4, gy: 5 }, 9000);
      placa.apagar();
      expect(placa.nome).toBeNull();
    } finally { vi.unstubAllGlobals(); }
  });

  it('aceite 9: a linha de texto das paginas antigas diz os dois objetivos de Cabedelo', () => {
    const id = 'fase-10-cabedelo';
    const dados = dadosDaFase(id);
    expect(objetivoEmTexto(criarFase(id, dados), dados)).toBe('Tome o forte · Tome o ancoradouro');
  });
});
