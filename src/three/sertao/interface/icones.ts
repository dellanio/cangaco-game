// As imagens dos paineis: retratos de predio, mercadorias e tropa. Imagem que o manifesto nao declara e `null`, e o painel
// usa o desenho dele sem imagem: nunca um 404, nunca a arte antiga.
import { enderecosDoGrupo } from '../manifesto';

const predios = enderecosDoGrupo('icones-predios');
const mercadorias = enderecosDoGrupo('icones-mercadorias');

/** K-TELA-RETRATO-DO-BANDO — o predio com a bandeira do lado de quem joga. */
export const iconeDoPredio = (lado: number) => (id: string): string | null => predios[`${id}-${lado}`] ?? null;
export const iconeDaMercadoria = (id: string): string | null => mercadorias[id] ?? null;
const personagens = enderecosDoGrupo('retratos-da-campanha');
/** O retrato em xilogravura de quem fala na campanha. */
export const retratoDoPersonagem = (id: string): string | null => personagens[id] ?? null;
const tropa = enderecosDoGrupo('retratos');
/** A tropa com o pano do lado de quem joga, no formato que `ui/barra-da-tropa.ts` procura. */
export const retratosDaTropa = (lado: number): Readonly<Record<string, string>> => Object.fromEntries(
  Object.entries(tropa).filter(([nome]) => nome.endsWith(`-${lado}`)).map(([nome, url]) => [`sprites/units/${nome.slice(0, -2)}/parado.png`, url]),
);
