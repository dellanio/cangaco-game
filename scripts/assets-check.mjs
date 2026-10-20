// Gate de ASSETS: todo arquivo em assets/, public/assets/ e public/models/ precisa estar no ASSETS.md com origem e licença; tamanho máximo.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
const MAX_MB = Number(process.env.ASSET_MAX_MB ?? 2);
const files = [];
const walk = (d) => { if (!existsSync(d)) return; for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (!f.startsWith(".")) files.push(p.replaceAll("\\", "/")); } };
walk("assets"); walk("public/assets"); walk("public/models"); walk("public/sprites"); // GLB próprios do Blender (D-029/D-030): cobertos pelo ASSETS.md como "modelo próprio"
const md = existsSync("ASSETS.md") ? readFileSync("ASSETS.md", "utf8") : "";
const fails = [];
for (const f of files) {
  const name = f.split("/").pop();
  // linha cobre o arquivo pelo nome OU por um diretório-pack (ex.: `public/assets/icons/kenney/`)
  const cobre = (l) => l.trim().startsWith("|") && (l.includes(name) || (l.match(/`([^`]+\/)`/g) || []).some((d) => f.startsWith(d.replaceAll("`", ""))));
  const lines = md.split("\n").filter(cobre);
  const line = lines.find((l) => /(CC0|CC-BY|MIT|gerado|procedural)/i.test(l)) ?? lines[0];
  if (name === "license.txt" || name.toLowerCase().startsWith("license")) continue;
  if (!line) fails.push(`${f}: não está no ASSETS.md`);
  else if (!/(CC0|CC-BY|MIT|gerado|procedural)/i.test(line)) fails.push(`${f}: sem licença reconhecida no ASSETS.md`);
  const mb = statSync(f).size / 1048576;
  const max = f.startsWith("public/sprites/") ? Number(process.env.SPRITE_MAX_MB ?? 3) : MAX_MB; // sheets HP-C (2048², RGBA pintado): teto próprio de 3 MB, medido e anotado no delta
  if (mb > max) fails.push(`${f}: ${mb.toFixed(1)} MB > ${max} MB (otimize com gltf-transform)`);
}
console.log(JSON.stringify({ arquivos: files.length, fails }, null, 2));
process.exit(fails.length ? 1 : 0);
