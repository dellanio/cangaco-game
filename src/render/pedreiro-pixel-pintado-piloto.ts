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
    ['trabalhar/s', { quadros: 8, fps: 10 }],
    ...['n', 'ne', 'l', 'se', 's'].map(d => ['parado/' + d, { quadros: 1, fps: 1 }] as const),
    ...['l', 's', 'se'].map(d => ['andar/' + d, { quadros: 8, tilesPorCiclo: 2 }] as const),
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
  aviso.append('PEDREIRO · PRÉVIA PARCIAL. Pintados: repouso em cinco vistas; caminhada L/O, S e SE/SO com oito quadros. Ofício sul pintado com oito quadros; recuperação 7→8 pode pulsar. Caminhada N/NE/NO, demais ofícios e morte continuam antigos. ');
  for (const [nome, texto] of [['pedreiro-andar', 'Andar leste'], ['pedreiro-andar-oeste', 'Andar oeste'], ['pedreiro-oficio-s', 'Ofício sul novo'], ['pedreiro-oficio', 'Ofício leste antigo']]) {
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
