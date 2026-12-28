export interface RetratoDoBuild { readonly fontes: string; readonly pagina: string }
export const FONTES: Readonly<Record<string, { readonly pagina: string; readonly comando: string; readonly entradas: readonly string[] }>>;
export function problemaDoBuild(saida: string, registro: RetratoDoBuild | null, agora: RetratoDoBuild): string | null;
export function exigirBuildAtual(saida: string): void;
