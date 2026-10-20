// Bot de BALANCEAMENTO: partidas sem render (Node). Uso: pnpm sim [-- --runs 200]
// Slice (t_3c233067): versão mínima — mede desfecho por política da sim roteirizada. WP-001 refina contra tuning/balance-targets.json.
import { writeFileSync, mkdirSync } from "node:fs";
import { runHeadless, type RunResult } from "../src/sim/run";
import { game } from "../src/game";
import tuning from "../tuning/game.json";

const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const runs = Number(arg("runs", "200"));
const report: Record<string, unknown> = { game: game.id, version: game.version, runsPerPolicy: runs, policies: {} as Record<string, unknown> };
const problems: string[] = [];
for (const p of Object.keys(game.policies)) {
  const rs: RunResult[] = [];
  for (let i = 0; i < runs; i++) rs.push(runHeadless(game, tuning as Record<string, unknown>, { seed: 1000 + i, policy: p, maxSeconds: 120 }));
  const count = (o: string) => rs.filter((r) => r.outcome === o).length;
  (report.policies as Record<string, unknown>)[p] = { won: count("won"), lost: count("lost"), timeout: count("timeout"), softlock: count("softlock"), error: count("error") };
  if (count("error")) problems.push(`${p}: ${count("error")} erro(s)`);
}
report.problems = problems;
mkdirSync("reports", { recursive: true });
writeFileSync("reports/balance.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(problems.length ? 1 : 0);
