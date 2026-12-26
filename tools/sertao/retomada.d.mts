export interface Tentativa { readonly fase: string; readonly intencao: string; readonly resultado: string }
export interface Marca { readonly entradas: string; readonly build: string; readonly navegador: string; readonly pontos: number }
export interface Parada extends Marca { readonly falhas: readonly string[]; readonly erros: readonly string[] }
export function porqueNaoRetoma(parada: Parada | null, agora: Marca): string | null;
export function deOndeRetoma(registro: readonly Tentativa[], fases: readonly string[]): { indice: number; perdeu: boolean; gastas: number };
