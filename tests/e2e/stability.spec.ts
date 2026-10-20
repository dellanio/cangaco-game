// Bot de ESTABILIDADE: pode ler estado interno. Procura crash, softlock, estado inválido e falha de restart.
import { expect, test } from "@playwright/test";

const RUNS = Number(process.env.STAB_RUNS ?? (process.env.FABRICA_MODO === "PRODUTIVO" ? 20 : 5));

test("partidas terminam sem crash/softlock e o restart funciona", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "estabilidade roda uma vez (desktop)");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/?seed=1&mute"); // testes funcionais sem pós-processamento (rápidos no sandbox sem GPU)
  await page.waitForFunction(() => (window as any).__game?.ready === true);
  const policies: string[] = (await page.evaluate(() => (window as any).__game.simulation.policies)).filter((p: string) => p !== "idle" && p !== "march-contact");
  for (let i = 0; i < RUNS; i++) {
    const policy = policies[i % policies.length];
    const r = await page.evaluate(([seed, p]) => {
      const g = (window as any).__game;
      g.simulation.reset(seed);
      return g.simulation.runToEnd(p, 1800);
    }, [100 + i, policy] as const);
    expect(["won", "lost"], `seed ${100 + i} ${policy}: ${r.outcome}`).toContain(r.outcome);
    const ents = await page.evaluate(() => (window as any).__game.getEntities());
    for (const e of ents) for (const v of [e.pos.x, e.pos.y, e.pos.z]) expect(Number.isFinite(v)).toBe(true);
    await page.evaluate(() => (window as any).__game.simulation.reset());
    expect(await page.evaluate(() => (window as any).__game.getState().status)).toBe("playing"); // o slice abre direto em jogo
  }
  await page.waitForTimeout(500); // deixa o render consumir os eventos
  expect(errors, errors.join("\n")).toEqual([]);
});
