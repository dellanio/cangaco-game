import { describe, expect, it } from "vitest";
import { World } from "../../src/sim/world";
import { runHeadless } from "../../src/sim/run";
import { game } from "../../src/game";
import tuning from "../../tuning/game.json";

const T = tuning as Record<string, unknown>;

describe("simulação do slice (duelo roteirizado)", () => {
  it("é determinística com a mesma seed", () => {
    const a = runHeadless(game, T, { seed: 7, policy: "greedy", maxSeconds: 120 });
    const b = runHeadless(game, T, { seed: 7, policy: "greedy", maxSeconds: 120 });
    expect(a).toEqual(b);
  });
  it("atacar leva a um desfecho (vitória ou derrota), sem softlock", () => {
    const r = runHeadless(game, T, { seed: 1, policy: "greedy", maxSeconds: 120 });
    expect(["won", "lost"]).toContain(r.outcome);
  });
  it("nasce em jogo com os dois combatentes nos spawns do GDD", () => {
    const w = new World(game, T, 3);
    expect(w.status).toBe("playing");
    const pos = [...w.entities.values()].map((e) => [e.kind, e.pos.x, e.pos.z]);
    expect(pos).toEqual([["axe_fighter", 3, 5], ["rebel", 8, 5]]);
  });
  it("o Retirante não persegue sem contato (sentinela)", () => {
    const w = new World(game, T, 3);
    for (let i = 0; i < 600; i++) w.step();
    const enemy = [...w.entities.values()].find((e) => e.kind === "rebel")!;
    expect(enemy.pos.x).toBe(8);
  });
  it("restart volta ao estado inicial", () => {
    const w = new World(game, T, 3);
    w.dispatch({ type: "attack", unit: "player-1", target: "enemy-1" });
    for (let i = 0; i < 300; i++) w.step();
    w.dispatch({ type: "restart" });
    expect(w.time).toBe(0);
    expect(w.entities.size).toBe(2);
  });
});
