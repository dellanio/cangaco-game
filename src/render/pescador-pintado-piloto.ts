import dados from '../../assets/sprites/previas/pescador-pintado/fisherman.json';
import url from '../../assets/sprites/previas/pescador-pintado/fisherman.png?url';
import type { PilotoDeUnidade } from './pilotos-de-unidades';

export const piloto: PilotoDeUnidade = {
  exigirCiclosCompletos: true,
  entrada: { id: 'fisherman', tipo: 'unidade', tamanho: [320, 320], footprint: [1, 1],
    anchor: [.5, .8625], escalaDeExibicao: .5, estados: {},
    licenca: 'Gerado nativamente para o projeto; candidata DEV, 2026-10-22',
    origem: { base: 'base/fisherman/ciclos-guiados-previa.json', semente: null } },
  sombra: { ponto: [160, 276], largura: 64, altura: 18, opacidade: .22 },
  atlas: { chave: 'unidade:fisherman:pescador-pintado', url, dados },
  ciclos: { 'parado/l': { quadros: 1, fps: 1 }, 'andar/l': { quadros: 8, tilesPorCiclo: 2 }, 'parado/se': { quadros: 1, fps: 1 }, 'trabalhar/se': { quadros: 8, fps: 10 } },
};
export function comPescadorPintado(anteriores: readonly PilotoDeUnidade[], busca: string): readonly PilotoDeUnidade[] {
  const p = new URLSearchParams(busca);
  if (p.get('unidadesPiloto') !== '1' || p.get('pescadorPintado') !== '1') return anteriores;
  return [...anteriores.filter(a => a.entrada.id !== 'fisherman'), piloto];
}
export function mostrarEstadoDaPrevia(): void {
  const aviso = document.createElement('aside'); aviso.id = 'estado-pilotos-unidades';
  aviso.style.cssText = 'position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:10000;background:#201b16ed;color:#f3e4ce;padding:8px 12px;font:12px sans-serif;max-width:650px;border:1px solid #a78b62';
  aviso.append('PESCADOR · EXPERIMENTO L/O, oito poses. Passagem não identificada; conferir recolhimento 4→5 e 8→1. Ofício SE/SO experimental: conferir extensão 5→6, retorno 6→7 e oscilação 7→8/8→1. Ofício L, carga e demais vistas atuais. Aprovação visual pendente. ');
  for (const rumo of ['l', 'o']) {
    const link = document.createElement('a'); const destino = new URL(window.location.href);
    destino.searchParams.set('cenarioUnidades', 'pescador-andar-' + rumo); link.href = destino.href;
    link.textContent = (rumo === 'l' ? 'Direita' : 'Esquerda') + ' · '; link.style.color = '#ffe0a0'; aviso.append(link);
  }
  const oficio = document.createElement('a'); const destino = new URL(window.location.href);
  destino.searchParams.set('cenarioUnidades', 'pescador-oficio-so'); oficio.href = destino.href; oficio.textContent = 'Pescar diagonal'; oficio.style.color = '#ffe0a0'; aviso.append(oficio);
  document.body.append(aviso);
}
