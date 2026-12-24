// As imagens dos paineis: retratos de predio, mercadorias e tropa. Imagem que o manifesto nao declara e `null`, e o painel
// usa o desenho dele sem imagem: nunca um 404, nunca a arte antiga.
import { enderecosDoGrupo } from '../manifesto';

const predios = enderecosDoGrupo('icones-predios');
const mercadorias = enderecosDoGrupo('icones-mercadorias');

export const iconeDoPredio = (id: string): string | null => predios[id] ?? null;
export const iconeDaMercadoria = (id: string): string | null => mercadorias[id] ?? null;
const personagens = enderecosDoGrupo('retratos-da-campanha');
/** O retrato em xilogravura de quem fala na campanha. */
export const retratoDoPersonagem = (id: string): string | null => personagens[id] ?? null;
/** No formato que `ui/barra-da-tropa.ts` procura. */
export const retratosDaTropa: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(enderecosDoGrupo('retratos')).map(([id, url]) => [`sprites/units/${id}/parado.png`, url]),
);
