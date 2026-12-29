// As imagens dos paineis: retratos de predio, mercadorias e tropa. Imagem que o manifesto nao declara e `null`, e o painel
// usa o desenho dele sem imagem: nunca um 404, nunca a arte antiga.
import { enderecosDoGrupo } from '../manifesto';

const predios = enderecosDoGrupo('icones-predios');
const mercadorias = enderecosDoGrupo('icones-mercadorias');

export const iconeDoPredio = (id: string): string | null => predios[id] ?? null;
export const iconeDaMercadoria = (id: string): string | null => mercadorias[id] ?? null;
const gibao = enderecosDoGrupo('gibao');
const RECURSOS: Readonly<Record<string, string>> = {
  timber: 'tabua', stone: 'pedra', coal: 'carvao', gold: 'ouro', iron: 'ferro', loaves: 'comida', sword: 'armas', iron_armor: 'armaduras',
};
/** O recurso da barra de cima e do preco: um modelo do kit, feito para se ler pequeno. Sem ele, o icone da mercadoria. */
export const iconeDoRecurso = (mercadoria: string): string | null => gibao[`recurso-${RECURSOS[mercadoria] ?? ''}`] ?? iconeDaMercadoria(mercadoria);
const DE_UM_SO = new Set(['timber', 'stone', 'coal', 'gold', 'iron']);
/** Nos paineis, a materia que a barra de cima mostra sozinha tem a mesma cara la e aqui; o resto usa o icone da propria mercadoria. */
export const iconeNoPainel = (mercadoria: string): string | null => (DE_UM_SO.has(mercadoria) ? iconeDoRecurso : iconeDaMercadoria)(mercadoria);
const personagens = enderecosDoGrupo('retratos-da-campanha');
/** O retrato em xilogravura de quem fala na campanha. */
export const retratoDoPersonagem = (id: string): string | null => personagens[id] ?? null;
/** No formato que `ui/barra-da-tropa.ts` procura. */
export const retratosDaTropa: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(enderecosDoGrupo('retratos')).map(([id, url]) => [`sprites/units/${id}/parado.png`, url]),
);
