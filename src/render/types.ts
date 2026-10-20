import type * as THREE from "three";
import type { Command } from "../sim/types";

/** Área importante da tela para o Visual QA: pontos do mundo cuja projeção não pode ficar sob o HUD (trilha, pads, objetivo...). */
export interface KeyArea {
  name: string;
  critical: boolean;
  points: THREE.Vector3[];
}

/** O que cada jogo fornece para a camada visual. Regras ficam na simulação; aqui só aparência. */
export interface GameRender {
  buildWorld(scene: THREE.Scene, ctx?: { target: "desktop" | "mobile"; diag?: "minicena" }): void;
  createView(kind: string): THREE.Object3D | null;
  pickable(kind: string): boolean;
  commandForTap(entityId: number | null, point: THREE.Vector3 | null): Command | null;
  /** Áreas que o HUD não pode cobrir e que definem a "área de jogo" (pnpm visual). */
  keyAreas(): KeyArea[];
}
