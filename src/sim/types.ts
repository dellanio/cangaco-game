// Contrato da simulação: TypeScript puro, sem three.js e sem DOM. Roda no navegador e no Node.
export interface Vec3 { x: number; y: number; z: number }

export interface Entity {
  id: number;
  kind: string;
  pos: Vec3;
  hp?: number;
  maxHp?: number;
  data: Record<string, number | string | boolean>;
}

/** Toda ação (do jogador, da UI ou de um bot) é um Command. `meaningful: false` = não conta como decisão. */
export interface Command {
  type: string;
  meaningful?: boolean;
  [k: string]: unknown;
}

/** Eventos para render, áudio, efeitos e testes. Nunca carregam objetos do three.js. */
export interface SimEvent {
  type: string;
  t: number;
  id?: number;
  kind?: string;
  pos?: Vec3;
  [k: string]: unknown;
}

export type Status = "ready" | "playing" | "paused" | "won" | "lost";

export interface System {
  name: string;
  update(world: import("./world").World, dt: number): void;
  /** Retorna true se tratou o comando. */
  onCommand?(world: import("./world").World, cmd: Command): boolean;
}

/** Política de bot: decide um comando (ou nada) olhando o mundo. */
export type Policy = (world: import("./world").World) => Command | null;

export interface GameDefinition {
  id: string;
  version: string;
  /** Monta o estado inicial (chamado em cada reset). */
  create(world: import("./world").World): void;
  systems: System[];
  /** Políticas para o bot de balanceamento/estabilidade (ex.: random, greedy, idle). */
  policies: Record<string, Policy>;
  /** Intervalo entre decisões das políticas, em segundos de jogo. */
  decisionIntervalS: number;
}
