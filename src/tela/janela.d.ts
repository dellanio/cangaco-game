/// <reference types="vite/client" />
// O que a pagina publica em `window` para os roteiros, alem de `__cangaco` (src/tela/debug.ts).
import type { ContadoresDoFundo } from './fundo-sonoro';
import type { ContadoresDeSom } from './som';
import type { ContadoresDoTrabalho } from './som-do-trabalho';

declare global {
  interface Window {
    __cangacoPartida?: {
      estadoSerializado(): string;
      /** O mapa da pagina (o id e o terreno de um tile), para o roteiro conferir que a fase abriu com o mapa dela. */
      mapa(): { readonly id: string; readonly hash: string };
      terreno(gx: number, gy: number): string | null;
    };
    /** Os contadores da camada de som. */
    __cangacoSom?: {
      contadores(): ContadoresDeSom & { readonly fundo: ContadoresDoFundo; readonly trabalho: ContadoresDoTrabalho };
      trilha(): Record<string, { readonly tocando: boolean; readonly tempo: number; readonly volume: number }>;
    };
  }
}
