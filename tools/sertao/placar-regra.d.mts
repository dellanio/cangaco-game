export interface Limite { readonly min?: number; readonly max?: number }
export interface ProvaDeclarada { readonly id: string; readonly tipo: 'imagem' | 'json' | 'log' | 'video'; readonly arquivo: string; readonly estado?: unknown; readonly exige?: readonly ({ readonly campo: string; readonly igual?: unknown } & Limite)[] }
export interface Caso { readonly id: string; readonly comando: readonly string[]; readonly entradas: readonly string[]; readonly testes?: readonly string[]; readonly provas: readonly ProvaDeclarada[] }
export interface Execucao { readonly caso: string; readonly saida: number; readonly commit: string; readonly hashDasEntradas: string; readonly testes?: readonly { readonly arquivo: string; readonly passaram: number; readonly falharam: number; readonly pulados: number }[]; readonly provas?: readonly { readonly id: string; readonly caminho: string; readonly sha256: string; readonly observado?: unknown }[] }
export interface Linha { readonly id: string; readonly provas?: readonly { readonly caso: string; readonly prova?: string; readonly onde?: string }[] }
export interface Placar { readonly execucoes: readonly Execucao[]; readonly linhas: Readonly<Record<string, readonly Linha[]>> }
export interface Contexto { ler(caminho: string): { readonly bytes: number; readonly sha256: string; json(): unknown } | null; ehAncestral(sha: string): boolean; hashDasEntradas(lista: readonly string[]): string; readonly head: string; readonly arvoreLimpa: boolean }
export interface Fechamento { readonly commit: string; readonly arvoreLimpa: boolean; readonly comandos: readonly { readonly comando: string; readonly saida: number }[] }
export const TOTAIS: Readonly<Record<string, number>>;
export const ITENS_DE_BATALHA: readonly string[];
export const ACEITES: Readonly<Record<string, readonly string[]>>;
export const COMANDOS_DO_FECHAMENTO: readonly string[];
export function conjuntosEsperados(dados: { readonly buildings: unknown; readonly units: unknown; readonly economy: unknown; readonly fases: readonly unknown[] }): Record<string, string[]>;
export function confere(declarado: unknown, observado: unknown): boolean;
export function motivoDaExecucao(execucao: Execucao, caso: Caso | undefined, contexto: Contexto): string | null;
export function conferirPlacar(p: { readonly placar: Placar; readonly casos: readonly Caso[]; readonly esperados: Readonly<Record<string, readonly string[]>>; readonly fechamento: Fechamento | null; readonly contexto: Contexto }): { readonly grupos: Record<string, { readonly cumpridos: string[]; readonly total: number }>; readonly erros: string[]; readonly faltas: string[] };
