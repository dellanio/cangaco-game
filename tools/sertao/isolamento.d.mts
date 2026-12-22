export interface Violacao { readonly arquivo: string; readonly motivo: string; readonly corrente?: readonly string[] }
export type Leitor = (caminho: string) => string | null;
export function motivoDaProibicao(caminho: string): string | null;
export function fechoDeImports(entradas: readonly string[], ler?: Leitor): Map<string, string | null>;
export function corrente(fecho: Map<string, string | null>, arquivo: string): string[];
export function violacoesDoFecho(fecho: Map<string, string | null>): Violacao[];
export function violacoesDosImports(entradas: readonly string[], ler?: Leitor): Violacao[];
export function urlsDoCss(css: string): string[];
export function violacoesDoCss(css: string): Violacao[];
export function violacoesDoBuild(manifesto: Readonly<Record<string, { readonly src?: string; readonly moduleIds?: readonly string[] }>>, arquivos: readonly string[]): Violacao[];
export function violacoesDasRequisicoes(urls: readonly string[]): Violacao[];
export function listarArquivos(pasta: string): string[];
