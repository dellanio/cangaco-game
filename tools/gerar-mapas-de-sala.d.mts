export const PASTA_DAS_SALAS: string;
export const MOLDE: { x0: number; y0: number; x1: number; y1: number };
export const IDS_DAS_SALAS: string[];
export function salaGerada(id: string): unknown;
export function escreverSala(sala: unknown): string;
export function pranchaDasSalas(ids?: string[]): { width: number; height: number; data: Uint8Array };
