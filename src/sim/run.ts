import { SIM_DT, World } from "./world";
import type { GameDefinition } from "./types";

export interface RunOptions { seed: number; policy: string; maxSeconds?: number }
export interface RunResult {
  seed: number;
  policy: string;
  outcome: "won" | "lost" | "timeout" | "softlock" | "error";
  durationS: number;
  state: Record<string, number | string | boolean>;
  pacing: ReturnType<World["pacing"]>;
  error?: string;
}

/** Joga uma partida inteira sem renderizar (Node ou navegador). Base dos bots de estabilidade e balanceamento. */
export function runHeadless(def: GameDefinition, tuning: Record<string, unknown>, opt: RunOptions): RunResult {
  const world = new World(def, tuning, opt.seed);
  const policy = def.policies[opt.policy];
  if (!policy) throw new Error(`política desconhecida: ${opt.policy} (existem: ${Object.keys(def.policies).join(", ")})`);
  const maxS = opt.maxSeconds ?? 1800;
  let outcome: RunResult["outcome"] = "timeout";
  try {
    return playOut(world, def, policy, maxS, opt);
  } catch (e) {
    outcome = "error";
    return { seed: opt.seed, policy: opt.policy, outcome, durationS: world.time, state: { ...world.state }, pacing: world.pacing(), error: String(e) };
  }
}

export function playOut(world: World, def: GameDefinition, policy: GameDefinition["policies"][string], maxS: number, opt: { seed: number; policy: string }): RunResult {
  world.dispatch({ type: "start", meaningful: false });
  let nextDecision = 0;
  let outcome: RunResult["outcome"] = "timeout";
  while (world.time < maxS) {
    if (world.time >= nextDecision) {
      const cmd = policy(world);
      if (cmd) world.dispatch(cmd);
      nextDecision = world.time + def.decisionIntervalS;
    }
    world.step(SIM_DT);
    world.drainEvents();
    if (world.status === "won" || world.status === "lost") { outcome = world.status; break; }
    if (world.isSoftlocked()) { outcome = "softlock"; break; }
  }
  return { seed: opt.seed, policy: opt.policy, outcome, durationS: world.time, state: { ...world.state }, pacing: world.pacing() };
}
