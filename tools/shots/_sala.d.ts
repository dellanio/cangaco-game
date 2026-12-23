export interface PaginaDaEspera { evaluate(leitura: () => number): Promise<number> }
export function esperarPasso(
  page: PaginaDaEspera, passo: number, opcoes?: { limite?: number; intervalo?: number },
): Promise<{ passo: number; segundos: number }>;
