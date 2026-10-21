import pedreiroDados from '../../assets/sprites/previas/ciclos-oito/stonemason.json';
import pedreiroUrl from '../../assets/sprites/previas/ciclos-oito/stonemason.png?url';
import lenhadorDados from '../../assets/sprites/previas/ciclos-oito/woodcutter.json';
import lenhadorUrl from '../../assets/sprites/previas/ciclos-oito/woodcutter.png?url';
import type { EntradaDeCamada } from './manifesto';
import type { PilotoDeUnidade } from './pilotos-de-unidades';
function entrada(id: string): EntradaDeCamada {
  return { id, tipo: 'unidade', tamanho: [192, 320], footprint: [1, 1], anchor: [.5, .8625],
    escalaDeExibicao: .5, estados: {}, licenca: 'Gerado nativamente para o projeto; candidata DEV',
    origem: { base: 'base/' + id + '/ciclos-oito-previa.json', semente: null } };
}
export const pilotos: readonly PilotoDeUnidade[] = [
  { sombra: { ponto: [96,276], largura: 64, altura: 18, opacidade: .22 }, entrada: entrada('stonemason'), atlas: { chave: 'unidade:stonemason:ciclos-oito', url: pedreiroUrl, dados: pedreiroDados },
    ciclos: Object.fromEntries([...['s','se','l','ne','n'].map(d => ['parado/' + d, { quadros: 1, fps: 1 }] as const),
      ['trabalhar/l', { quadros: 6, fps: 10 }]]) },
  { sombra: { ponto: [96,276], largura: 64, altura: 18, opacidade: .22 }, entrada: entrada('woodcutter'), atlas: { chave: 'unidade:woodcutter:ciclos-oito', url: lenhadorUrl, dados: lenhadorDados },
    ciclos: { 'parado/s': { quadros: 1, fps: 1 }, 'parado/se': { quadros: 1, fps: 1 }, 'trabalhar/s': { quadros: 16, fps: 10 } } },
];

/** Painel exclusivo de DEV: não deixa o fallback parecer uma caminhada nova. */
export function mostrarEstadoDaPrevia(): void {
  const aviso = document.createElement('aside');
  aviso.id = 'estado-pilotos-unidades';
  aviso.style.cssText = 'position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:10000;background:#201b16ed;color:#f3e4ce;padding:8px 12px;font:12px sans-serif;max-width:600px;border:1px solid #a78b62';
  aviso.append('PRÉVIA PARCIAL · Caminhadas atuais (8 quadros); novas tentativas reprovadas. Pedreiro: repouso5 vistas + ofício L/O (6). Lenhador: repouso S/SE/SO e corte S (16) preservados. ');
  for (const [nome, label] of [['pedreiro-oficio','Pedreiro: ofício'],['pedreiro-andar','Pedreiro: andar atual'],['pedreiro-andar-oeste','Pedreiro: esquerda atual'],['lenhador-oficio','Lenhador: corte'],['lenhador-andar','Lenhador: andar atual']]) {
    const link = document.createElement('a');
    link.textContent = label + ' · ';
    link.style.color = '#ffe0a0';
    const url = new URL(window.location.href);
    url.searchParams.set('cenarioUnidades', nome!);
    link.href = url.href;
    aviso.append(link);
  }
  const alvo = document.createElement('a');
  const url = new URL(window.location.href);
  const translucido = url.searchParams.get('alvosDaPrevia') === 'translucidos';
  if (translucido) url.searchParams.delete('alvosDaPrevia'); else url.searchParams.set('alvosDaPrevia','translucidos');
  alvo.href = url.href; alvo.style.color = '#ffe0a0';
  alvo.textContent = translucido ? 'Alvos translúcidos (18%): voltar ao normal' : 'Ver gesto com alvos translúcidos';
  aviso.append(alvo);
  document.body.append(aviso);
}
