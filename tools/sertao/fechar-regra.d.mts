export interface LinhaDoFechamento { readonly comando: string; readonly saida: number; readonly segundos: number; readonly log: string }
export interface RegistroDoFechamento {
  readonly commit: string; readonly arvoreLimpa: boolean; readonly inicio: string;
  readonly comandos: readonly LinhaDoFechamento[];
  readonly tentativas?: readonly (LinhaDoFechamento & { readonly motivo: string })[];
}
export const TETO_DE_REPROVACOES: number;
export function oQueRefazer(
  registro: RegistroDoFechamento | null, agora: { readonly commit: string; readonly arvoreLimpa: boolean; readonly motivo: string },
): { readonly recusa: string } | { readonly comandos: readonly string[] };
export function comLinha(registro: RegistroDoFechamento, linha: LinhaDoFechamento, motivo: string): RegistroDoFechamento;
