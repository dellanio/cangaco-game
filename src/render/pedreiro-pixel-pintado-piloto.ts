import registro from '../../assets/base/stonemason/pixel-pintado-previa.json';
import dados from '../../assets/sprites/previas/pedreiro-pixel/stonemason.json';
import url from '../../assets/sprites/previas/pedreiro-pixel/stonemason.png?url';
import type { PilotoDeUnidade } from './pilotos-de-unidades';

export const piloto: PilotoDeUnidade = {
  entrada: {
    id: 'stonemason', tipo: 'unidade', tamanho: [192, 320], footprint: [1, 1],
    anchor: [.5, .8625], escalaDeExibicao: .5, estados: {},
    licenca: 'Arte gerada nativamente para o projeto; previa DEV, 2026-10-21',
    origem: { base: 'base/stonemason/pixel-pintado-previa.json', semente: null },
  },
  sombra: { ponto: [96, 276], largura: 64, altura: 18, opacidade: .22 },
  atlas: { chave: 'unidade:stonemason:pixel-pintado', url, dados },
  ciclos: Object.fromEntries([
    ...registro.states.morrer.map(d => ['morrer/' + d, { quadros: 12, fps: 10, laco: false }] as const),
    ...registro.states.trabalhar.map(d => ['trabalhar/' + d, { quadros: 8, fps: 10 }] as const),
    ...['n', 'ne', 'l', 'se', 's'].map(d => ['parado/' + d, { quadros: 1, fps: 1 }] as const),
    ...['l', 's', 'se', 'n'].map(d => ['andar/' + d, { quadros: 8, tilesPorCiclo: 2 }] as const),
  ]),
};

/** Os ciclos ausentes continuam no seletor legado, sem misturar quadros no mesmo ciclo. */
export function comPedreiroPixelPintado(anteriores: readonly PilotoDeUnidade[], busca: string): readonly PilotoDeUnidade[] {
  const p = new URLSearchParams(busca);
  if (p.get('unidadesPiloto') !== '1' || p.get('pedreiroPixelPintado') !== '1') return anteriores;
  return [...anteriores.filter(a => a.entrada.id !== 'stonemason'), piloto];
}

export function mostrarEstadoDaPrevia(): void {
  const aviso = document.createElement('aside');
  aviso.id = 'estado-pilotos-unidades';
  aviso.style.cssText = 'position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:10000;background:#201b16ed;color:#f3e4ce;padding:8px 12px;font:12px sans-serif;max-width:650px;border:1px solid #a78b62';
  aviso.append('PEDREIRO · PRÉVIA PARCIAL. Repouso: oito direções. Caminhada: N, L/O, S e SE/SO, oito quadros. Ofício pintado: ' + registro.states.trabalhar.join(', ') + '. Ofício N/NE/NO, caminhada NE/NO e morte N/NE/NO continuam antigos. Morte pintada S/L/O/SE/SO: oito poses e quatro fades. Conferência visual pendente. ');
  for (const [nome, texto] of [['pedreiro-morte-s', 'Morte S'], ['pedreiro-morte-l', 'Morte L'], ['pedreiro-morte-se', 'Morte SE'], ['pedreiro-andar', 'Andar L'], ['pedreiro-andar-oeste', 'Andar O'], ['pedreiro-andar-n', 'Andar N'], ['pedreiro-oficio-s', 'Ofício S'], ['pedreiro-oficio', 'Ofício L'], ['pedreiro-oficio-se', 'Ofício SE'], ['pedreiro-oficio-ne', 'Ofício NE'], ['pedreiro-oficio-n', 'Ofício N']]) {
    const link = document.createElement('a');
    const destino = new URL(window.location.href);
    destino.searchParams.set('cenarioUnidades', nome!);
    link.href = destino.href;
    link.textContent = texto + ' · ';
    link.style.color = '#ffe0a0';
    aviso.append(link);
  }
  document.body.append(aviso);
}
