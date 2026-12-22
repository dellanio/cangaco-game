// K-TELA-SERTAO-PAGINA (aceite 3) — a pele nova do HUD. As regras de layout de src/ui/estilo.css sao neutras e continuam
// as mesmas; as imagens dele sao do visual antigo. Este passo do Vite age so no pedido `estilo.css?sertao` e troca cada
// `assets/sprites/ui/<nome>` por `/sertao-novo/ui/<nome>`. O 2D e o 3D anterior pedem `estilo.css` sem nada, e nao mudam.
import { existsSync, readFileSync } from 'node:fs';

const LISTA = new URL('./pele-pendente.json', import.meta.url);
/** As imagens do HUD ainda por fazer. Enquanto o nome esta aqui, a pagina nova fica sem aquela imagem (nunca com a antiga). */
export const imagensPendentes = JSON.parse(readFileSync(LISTA, 'utf8')).pendentes;

export function ehPedidoDaPele(id) {
  const [caminho, busca = ''] = id.split('?');
  return caminho.replaceAll('\\', '/').endsWith('/src/ui/estilo.css') && busca.split('&').some((p) => p === 'sertao' || p.startsWith('sertao='));
}

export function vestir(css) {
  return css.replace(/url\(\s*(['"]?)(?:\.\.\/)+assets\/sprites\/ui\/([^'")]+)\1\s*\)/g, (_tudo, _aspas, nome) => (
    imagensPendentes.includes(nome) ? 'linear-gradient(transparent, transparent)' : `url('/sertao-novo/ui/${nome}')`));
}

export function peleDoSertao() {
  return {
    name: 'pele-do-sertao',
    enforce: 'pre',
    transform(codigo, id) {
      if (!ehPedidoDaPele(id)) return null;
      for (const nome of imagensPendentes) if (existsSync(`public/sertao-novo/ui/${nome}`)) this.warn(`pele: ${nome} ja existe e continua na lista de pendentes`);
      return { code: vestir(codigo), map: null };
    },
  };
}
