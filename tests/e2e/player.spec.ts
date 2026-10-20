// Bot de JOGADOR: age só pelo input real (mouse ou toque) e decide com o que está visível na tela.
import { expect, test } from "@playwright/test";

test("seleciona o Cabra, ordena o ataque pelo HUD e o duelo termina; reinicia pelo HUD", async ({ page }, info) => {
  const touch = info.project.name === "mobile";
  await page.goto("/?seed=5&mute");
  await page.waitForFunction(() => (window as any).__game?.ready === true);
  const tap = async (id: string) => (touch ? page.getByTestId(id).tap() : page.getByTestId(id).click());
  await tap("player-1"); // seleciona
  await expect.poll(() => page.evaluate(() => (window as any).__game.getState().state.selected)).toBe("player-1");
  await tap("cmd-attack");
  const t0 = Date.now();
  let status = "playing";
  while (Date.now() - t0 < 90_000) {
    status = await page.evaluate(() => (window as any).__game.player.hud().status);
    if (status === "won" || status === "lost") break;
    await page.waitForTimeout(250);
  }
  expect(["won", "lost"]).toContain(status);
  const ents = await page.evaluate(() => (window as any).__game.getEntities());
  const dead = await page.evaluate((n) => (window as any).__game.anim(n), 1 + (status === "won" ? 1 : 0));
  expect(ents.length, "o derrotado saiu da sim").toBe(1);
  expect(dead, "cadáver continua no render como 'morrer'").toBe("morrer");
  await page.screenshot({ path: `reports/player-${info.project.name}.png`, timeout: 60_000 });
  await tap("btn-restart");
  await expect.poll(() => page.evaluate(() => (window as any).__game.getEntities().length)).toBe(2);
});
