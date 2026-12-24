// As vozes da batalha tem teto, o aviso passa sempre, e trocar de partida nao deixa voz presa.
import { describe, expect, it } from 'vitest';
import som from '../../data/som.json';
import { criarCamadaDeSom } from '../../src/render/som';
import type { TabelaDeSom } from '../../src/render/som';
import { criarTocadorDeBuffers } from '../../src/render/tocador-de-som';
import type { ContextoDeAudio } from '../../src/render/tocador-de-som';
import { criarVozes } from '../../src/render/vozes';
import { step } from '../../src/sim/tick';
import { MISTURADA, tropasFrenteAFrente } from '../helpers/batalha-ate-o-fim';

const esperarPromessas = (): Promise<void> => new Promise((r) => { setTimeout(r, 0); });

/** Um navegador falso: guarda quem comecou a soar, e o teste diz quando cada um acaba. */
function audioFalso(): { ctx: ContextoDeAudio; soando: (() => void)[] } {
  const soando: (() => void)[] = [];
  const ctx: ContextoDeAudio = {
    state: 'running', destination: {}, resume: () => Promise.resolve(), decodeAudioData: () => Promise.resolve({}),
    createBufferSource: () => {
      const fonte: ReturnType<ContextoDeAudio['createBufferSource']> = { buffer: null, onended: null, connect: () => undefined, start: () => { soando.push(() => { fonte.onended?.(); }); } };
      return fonte;
    },
    createGain: () => ({ gain: { value: 1 }, connect: () => undefined }),
  };
  return { ctx, soando };
}

describe('K-TELA-AUDIO-DA-PARTIDA', () => {
  it('o teto corta o que se repete, nunca o aviso, e a voz que acaba abre lugar uma vez so', () => {
    const v = criarVozes({ teto: 3, porSom: 2, avisos: ['alarme'] });
    const golpe = v.entrar('golpe');
    expect(golpe).not.toBeNull();
    expect(v.entrar('golpe')).not.toBeNull();
    expect(v.entrar('golpe'), 'o terceiro do mesmo som').toBeNull();
    expect(v.entrar('tiro')).not.toBeNull();
    expect(v.entrar('queda'), 'a quarta voz').toBeNull();
    for (let i = 0; i < 5; i += 1) expect(v.entrar('alarme')).not.toBeNull();
    expect(v.contadores()).toEqual({ vivas: 8, pico: 8, cortadas: 2 });
    golpe?.(); golpe?.();
    expect(v.entrar('golpe')).not.toBeNull();
    expect(v.entrar('queda')).toBeNull();
  });

  it('numa batalha de 60 por lado as vozes ficam no teto, e a derrota soa por cima dela', async () => {
    const { ctx, soando } = audioFalso();
    const vozes = criarVozes(som.vozes);
    const ids = Object.keys(som.sons).filter((id) => !id.startsWith('_'));
    const urls = Object.fromEntries(ids.map((id) => [id, `/${id}`]));
    const camada = criarCamadaDeSom(som as unknown as TabelaDeSom, new Set(ids), criarTocadorDeBuffers(urls, () => ctx, () => Promise.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) }), vozes));
    let s = tropasFrenteAFrente(60, MISTURADA);
    const de = (lado: number): string[] => s.unidades.ordem.filter((id) => s.unidades.porId[id]?.lado === lado);
    s = step(s, []);
    s = step(s, [{ type: 'AttackUnit', unidades: de(0), alvo: de(1)[0]!, lado: 0 }, { type: 'AttackUnit', unidades: de(1), alvo: de(0)[0]!, lado: 1 }]);
    // cada som dura seis passos: o que comecou no passo t acaba no t + 6
    const acabam: (() => void)[][] = [];
    let maior = 0;
    for (let t = 0; t < 400; t += 1) {
      s = step(s, []);
      camada.aoPasso(s, 0); camada.quadro();
      // o arquivo de cada som chega numa promessa, e o primeiro golpe pode vir em qualquer passo
      await esperarPromessas();
      acabam.push(soando.splice(0));
      for (const fim of acabam[t - 6] ?? []) fim();
      maior = Math.max(maior, vozes.contadores().vivas);
    }
    const c = vozes.contadores();
    expect(maior).toBeGreaterThan(som.vozes.porSom);
    expect(maior).toBeLessThanOrEqual(som.vozes.teto);
    camada.pedir('defeat'); camada.quadro(); await esperarPromessas();
    const antes = soando.length;
    camada.pedir('defeat'); camada.quadro();
    expect(soando.length - antes).toBe(1);
    expect(vozes.contadores().cortadas).toBe(c.cortadas);
    // troca de partida: nada do passo anterior sobra para tocar, e as vozes vivas acabam sozinhas
    camada.reiniciar(); camada.quadro();
    expect(soando.length - antes).toBe(1);
    for (const lote of acabam.slice(-6)) for (const fim of lote) fim();
    for (const fim of soando) fim();
    expect(vozes.contadores().vivas).toBe(0);
  }, 30_000);

  it('todo aviso da lista tem som e nao se repete na lista', () => {
    expect(new Set(som.vozes.avisos).size).toBe(som.vozes.avisos.length);
    for (const id of som.vozes.avisos) expect(som.sons, id).toHaveProperty(id);
  });
});
