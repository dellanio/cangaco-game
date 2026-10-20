import * as THREE from "three";
import type { World } from "../sim/world";
import { playOut } from "../sim/run";
import type { Command } from "../sim/types";
import type { PerfMetrics } from "../core/metrics";
import type { Loop } from "../core/loop";
import type { GameRender } from "../render/types";
import { SIM_DT } from "../sim/world";

/**
 * CONTRATO window.__game (versão 1). Documentado em docs/GAME-API.md. Não adicione propriedades soltas.
 * - simulation.*  → API interna (bots de estabilidade e balanceamento). Pode ler/forçar estado.
 * - player.*      → só informação que o jogador VÊ (para o bot de jogador decidir) + projeção para tela.
 *                    O bot de jogador age SEMPRE pelo input real (mouse/toque do Playwright), nunca por dispatch.
 */
export const GAME_API_VERSION = "1.3"; // 1.1: simulation.advance, player.keyAreas, player.target; 1.2: anim(id), view.*; 1.3: presentation() (aditivo)

export function installGameApi(world: World, camera: THREE.Camera, canvas: HTMLCanvasElement, perf: PerfMetrics, loop: Loop, render: GameRender, target: string, extra: { anim?: (id: number) => string; presentation?: () => unknown; view?: { preset: () => string; setPreset: (p: "iso" | "pianco34") => void } } = {}) {
  const toScreen = (x: number, y: number, z: number) => {
    const v = new THREE.Vector3(x, y, z).project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, onScreen: v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 };
  };
  const api = {
    version: GAME_API_VERSION,
    game: { id: world.def.id, version: world.def.version },
    ready: true,
    getState: () => world.snapshot(),
    getMetrics: () => ({ perf: perf.snapshot(), pacing: world.pacing() }),
    getEntities: () => [...world.entities.values()].map((e) => ({ id: e.id, kind: e.kind, pos: { ...e.pos }, hp: e.hp, maxHp: e.maxHp })),
    events: (n = 50) => world.log.slice(-n),
    simulation: {
      reset: (seed?: number) => world.dispatch({ type: "restart", seed, meaningful: false }),
      setSeed: (seed: number) => world.reset(seed),
      dispatch: (cmd: Command) => world.dispatch(cmd),
      setTimeScale: (k: number) => { loop.timeScale = k; },
      /** Avança N segundos de simulação de uma vez (prints de estados do Visual QA). */
      advance: (seconds: number) => { const n = Math.round(seconds / SIM_DT); for (let i = 0; i < n && world.status === "playing"; i++) world.step(SIM_DT); },
      /** Joga a partida atual até o fim com uma política, sem renderizar (rápido). */
      runToEnd: (policy: string, maxSeconds = 1800) => playOut(world, world.def, world.def.policies[policy], maxSeconds, { seed: world.seed, policy }),
      policies: Object.keys(world.def.policies),
    },
    player: {
      /** Entidades visíveis na tela, com posição em pixels (o que um humano veria). */
      visible: () => [...world.entities.values()].map((e) => ({ id: e.id, kind: e.kind, hp: e.hp, screen: toScreen(e.pos.x, e.pos.y, e.pos.z) })).filter((e) => e.screen.onScreen),
      hud: () => ({ status: world.status, ...world.state }),
      worldToScreen: toScreen,
      /** Câmera viva (leitura): posição, alvo (raio central × plano y do alvo), azimute/elevação e verticalSpan — o visual-checks compara com a Golden Scene canônica (D-024). */
      cameraState: () => {
        const o = camera as THREE.OrthographicCamera, d = new THREE.Vector3(); o.getWorldDirection(d);
        const y = 0.65, k = (y - o.position.y) / d.y, tgt = o.position.clone().addScaledVector(d, k);
        return { position: o.position.toArray(), target: tgt.toArray(), verticalSpan: o.top - o.bottom, azimuthDeg: THREE.MathUtils.radToDeg(Math.atan2(o.position.x - tgt.x, o.position.z - tgt.z)), elevationDeg: THREE.MathUtils.radToDeg(Math.asin(-d.y)) };
      },
      /** Alvo de composição ativo (desktop | mobile) da Golden Scene. */
      target,
      /** Áreas importantes projetadas na tela (retângulo envolvente em px) — usadas pelo visual-checks. */
      keyAreas: () => render.keyAreas().map((a) => {
        const pts = a.points.map((p) => toScreen(p.x, p.y, p.z));
        const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
        return { name: a.name, critical: a.critical, rect: { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }, points: pts };
      }),
    },
    /** 1.2: animação corrente de um combatente ("parado" | "andar" | "atacar" | "levar-golpe" | "morrer"); cadáver segue reportando "morrer". */
    anim: (id: number) => extra.anim?.(id) ?? "",
    /** 1.3: estado real da apresentação (views vivas/mortas, aro, pickable, efeitos). Leitura apenas. */
    presentation: () => extra.presentation?.() ?? null,
    /** 1.2: preset de câmera (iso | pianco34) — a troca não altera a simulação. */
    view: { preset: () => extra.view?.preset() ?? "iso", setPreset: (p: "iso" | "pianco34") => extra.view?.setPreset(p) },
    perf: { reset: () => perf.reset() },
    /** Congela o render num frame (prints estáveis) e retoma. */
    frame: { freeze: () => loop.freeze(), resume: () => loop.resume() },
  };
  (window as unknown as { __game: typeof api }).__game = api;
  return api;
}
