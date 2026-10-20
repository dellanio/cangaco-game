// Regressão T1: morte → reinício → seleção e ataque pelo INPUT REAL (mouse no desktop, toque no mobile), duas vezes seguidas.
// O bug do R1: após o reinício, a view do Retirante continuava "morta" (sem aro, fora dos pickables) e o clique/toque não o atacava mais.
// Aqui nada é despachado: seleção e ordem de ataque saem de pointer events; window.__game só LÊ estado (presentation, events, hud).
import { expect, test, type Page } from "@playwright/test";

interface View { instance: string; dead: boolean; settled: boolean; pickable: boolean; ringVisible: boolean; inSim: boolean; anim: string }
interface Presentation { epoch: number; views: View[] }
interface Game {
  ready: boolean;
  presentation(): Presentation;
  events(n?: number): { type: string; target?: string; unit?: string }[];
  getEntities(): { id: number; kind: string; hp: number; pos: { x: number; y: number; z: number } }[];
  getState(): { status: string; state: Record<string, unknown> };
  player: { worldToScreen(x: number, y: number, z: number): { x: number; y: number; onScreen: boolean } };
  simulation: { setTimeScale(k: number): void };
}
declare global { interface Window { __game: Game } }

const KINDS = { "player-1": "axe_fighter", "enemy-1": "rebel" } as const;

test("morte → reinício → seleciona e ataca de novo por input real (2 ciclos)", async ({ page }, info) => {
  const touch = info.project.name === "mobile";
  await page.goto("/?seed=7&mute");
  await page.waitForFunction(() => window.__game?.ready === true);

  /** Ponto de tela do peito (y = 1,0 u) da unidade — onde um jogador clicaria. */
  const chest = async (instance: keyof typeof KINDS) =>
    page.evaluate((kind) => {
      const e = window.__game.getEntities().find((q) => q.kind === kind)!;
      const p = window.__game.player.worldToScreen(e.pos.x, 1.0, e.pos.z);
      return { x: p.x, y: p.y, on: p.onScreen };
    }, KINDS[instance]);

  const tapOn = async (instance: keyof typeof KINDS, button: "left" | "right") => {
    const p = await chest(instance);
    expect(p.on, `${instance} visível na tela`).toBe(true);
    if (touch) await page.touchscreen.tap(p.x, p.y);
    else await page.mouse.click(p.x, p.y, { button });
  };

  const presentation = (pg: Page) => pg.evaluate(() => window.__game.presentation());

  for (let ciclo = 1; ciclo <= 2; ciclo++) {
    // estado inicial do ciclo: tudo vivo, selecionável, com aro
    const ini = await presentation(page);
    expect(ini.views.map((v) => v.instance).sort(), `ciclo ${ciclo}: duas views`).toEqual(["enemy-1", "player-1"]);
    for (const v of ini.views) {
      expect(v.dead, `ciclo ${ciclo}: ${v.instance} não está morto`).toBe(false);
      expect(v.pickable, `ciclo ${ciclo}: ${v.instance} selecionável`).toBe(true);
      expect(v.ringVisible, `ciclo ${ciclo}: ${v.instance} com aro`).toBe(true);
      expect(v.anim, `ciclo ${ciclo}: ${v.instance} anim`).not.toBe("morrer");
    }
    // 1) seleciona o Cabra por input real
    await tapOn("player-1", "left");
    await expect.poll(() => page.evaluate(() => String(window.__game.getState().state.selected))).toBe("player-1");
    // 2) botão direito (desktop) / toque (mobile) no Retirante = ordem de ataque
    await tapOn("enemy-1", "right");
    await expect.poll(() => page.evaluate(() => window.__game.events(80).some((e) => e.type === "order" && e.target === "enemy-1")), `ciclo ${ciclo}: ordem de ataque registrada`).toBe(true);
    // 3) acelera até o fim do duelo e espera a queda assentar (critério de estado, não de tempo)
    await page.evaluate(() => window.__game.simulation.setTimeScale(6));
    await expect.poll(() => page.evaluate(() => window.__game.getState().status), { timeout: 90_000 }).toMatch(/won|lost/);
    await page.evaluate(() => window.__game.simulation.setTimeScale(1));
    await expect
      .poll(async () => (await presentation(page)).views.some((v) => v.dead && v.settled), { timeout: 30_000, message: "queda assentada" })
      .toBe(true);
    // 4) reinício pelo HUD (input real)
    const epoch = (await presentation(page)).epoch;
    if (touch) await page.getByTestId("btn-restart").tap();
    else await page.getByTestId("btn-restart").click();
    await expect.poll(async () => (await presentation(page)).epoch, { message: "apresentação recriada" }).toBeGreaterThan(epoch);
    await expect.poll(() => page.evaluate(() => window.__game.getEntities().length)).toBe(2);
  }
  // último reinício: ainda é possível selecionar e atacar
  await tapOn("player-1", "left");
  await tapOn("enemy-1", "right");
  await expect.poll(() => page.evaluate(() => window.__game.events(80).some((e) => e.type === "order" && e.target === "enemy-1"))).toBe(true);
  await page.screenshot({ path: `reports/reset-input-${info.project.name}.png`, timeout: 60_000 });
});
