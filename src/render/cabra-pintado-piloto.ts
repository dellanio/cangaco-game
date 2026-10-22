import dados from '../../assets/sprites/previas/cabra-pintado/militia.json';
import url from '../../assets/sprites/previas/cabra-pintado/militia.png?url';
import type { PilotoDeUnidade } from './pilotos-de-unidades';

export const piloto: PilotoDeUnidade = {
  exigirCiclosCompletos: true,
  entrada: {
    id: 'militia', tipo: 'unidade', tamanho: [320, 320], footprint: [1, 1],
    anchor: [.5, .8625], escalaDeExibicao: .5, estados: {},
    licenca: 'Arte gerada nativamente para o projeto; previa DEV, 2026-10-22',
    origem: { base: 'base/militia/ciclos-guiados-previa.json', semente: null },
  },
  sombra: { ponto: [160, 276], largura: 64, altura: 18, opacidade: .22 },
  atlas: { chave: 'unidade:militia:cabra-pintado', url, dados },
  ciclos: { 'parado/s': { quadros: 1, fps: 1 }, 'parado/l': { quadros: 1, fps: 1 },
    'atacar/s': { quadros: 8, fps: 10 }, 'andar/l': { quadros: 8, tilesPorCiclo: 2 } },
};

export function comCabraPintado(anteriores: readonly PilotoDeUnidade[], busca: string): readonly PilotoDeUnidade[] {
  const p = new URLSearchParams(busca);
  if (p.get('unidadesPiloto') !== '1' || p.get('cabraPintado') !== '1') return anteriores;
  return [...anteriores.filter(a => a.entrada.id !== 'militia'), piloto];
}

export function mostrarEstadoDaPrevia(): void {
  const aviso = document.createElement('aside');
  aviso.id = 'estado-pilotos-unidades';
  aviso.style.cssText = 'position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:10000;background:#201b16ed;color:#f3e4ce;padding:8px 12px;font:12px sans-serif;max-width:650px;border:1px solid #a78b62';
  aviso.append('CABRA · PRÉVIA PARCIAL. Repouso e ataque frontal pintados (oito quadros de ataque). Caminhada L/O experimental; a pose 7 eleva o tronco. Caminhada e outras vistas continuam no ciclo atual fora desse perfil. Ressalvas: apoio, passagem 6→7→8 e fechamento do ciclo. Conferência visual pendente. ');
  for (const [nome, texto] of [['cabra-combate-s', 'Ataque frontal'], ['cabra-andar-l', 'Andar para direita'], ['cabra-andar-o', 'Andar para esquerda'], ['cabra-andar-s', 'Caminhada frontal atual']]) {
    const link = document.createElement('a');
    const destino = new URL(window.location.href);
    destino.searchParams.set('cenarioUnidades', nome!);
    link.href = destino.href; link.textContent = texto + ' · '; link.style.color = '#ffe0a0';
    aviso.append(link);
  }
  document.body.append(aviso);
}
