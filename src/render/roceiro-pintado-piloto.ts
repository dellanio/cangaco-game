import dados from '../../assets/sprites/previas/roceiro-pintado/farmer.json';
import url from '../../assets/sprites/previas/roceiro-pintado/farmer.png?url';
import type { PilotoDeUnidade } from './pilotos-de-unidades';

export const piloto: PilotoDeUnidade = {
  exigirCiclosCompletos: true,
  entrada: { id: 'farmer', tipo: 'unidade', tamanho: [320, 320], footprint: [1, 1],
    anchor: [.5, .8625], escalaDeExibicao: .5, estados: {},
    licenca: 'Gerado nativamente para o projeto; candidata DEV, 2026-10-22',
    origem: { base: 'base/farmer/ciclos-guiados-previa.json', semente: null } },
  sombra: { ponto: [160, 276], largura: 64, altura: 18, opacidade: .22 },
  atlas: { chave: 'unidade:farmer:roceiro-pintado', url, dados },
  ciclos: { 'parado/l': { quadros: 1, fps: 1 }, 'andar/l': { quadros: 8, tilesPorCiclo: 2 },
    'parado/s': { quadros: 1, fps: 1 }, 'colher/s': { quadros: 8, fps: 10 } },
};
export function comRoceiroPintado(anteriores: readonly PilotoDeUnidade[], busca: string): readonly PilotoDeUnidade[] {
  const p = new URLSearchParams(busca);
  if (p.get('unidadesPiloto') !== '1' || p.get('roceiroPintado') !== '1') return anteriores;
  return [...anteriores.filter(a => a.entrada.id !== 'farmer'), piloto];
}
export function mostrarEstadoDaPrevia(): void {
  const aviso = document.createElement('aside');
  aviso.id = 'estado-pilotos-unidades';
  aviso.style.cssText = 'position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:10000;background:#201b16ed;color:#f3e4ce;padding:8px 12px;font:12px sans-serif;max-width:650px;border:1px solid #a78b62';
  aviso.append('ROCEIRO · PRÉVIA PARCIAL. Repouso e caminhada L/O pintados, oito poses. Conferir passagem 7 e fechamento 8→1. Colher S pintado; conferir retorno 6→7. Semear, carga e outras vistas continuam atuais. Aprovação visual pendente. ');
  for (const [nome, texto] of [['roceiro-andar-l', 'Andar para direita'], ['roceiro-andar-o', 'Andar para esquerda'], ['roceiro-colher-s', 'Colher de frente']]) {
    const link = document.createElement('a'); const destino = new URL(window.location.href);
    destino.searchParams.set('cenarioUnidades', nome!); link.href = destino.href;
    link.textContent = texto + ' · '; link.style.color = '#ffe0a0'; aviso.append(link);
  }
  document.body.append(aviso);
}
