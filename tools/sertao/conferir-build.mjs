// K-TELA-SERTAO-PAGINA — depois do `build:sertao`: o que saiu nao pode ter nada do visual antigo, nem faltar arte apontada.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { listarArquivos, urlsDoCss, violacoesDoBuild } from './isolamento.mjs';

const SAIDA = 'dist-sertao';
const arquivos = listarArquivos(SAIDA);
const manifesto = JSON.parse(readFileSync(`${SAIDA}/.vite/manifest.json`, 'utf8'));
const problemas = violacoesDoBuild(manifesto, arquivos).map((v) => `${v.arquivo}: ${v.motivo}`);
for (const css of arquivos.filter((a) => a.endsWith('.css'))) {
  for (const url of urlsDoCss(readFileSync(css, 'utf8'))) {
    if (/^(https?:|data:|#)/.test(url)) continue;
    const alvo = url.startsWith('/') ? `${SAIDA}${url}` : new URL(url, `file:///${css}`).pathname.slice(1);
    if (!existsSync(alvo.split('?')[0])) problemas.push(`${css}: ${url} nao existe no build`);
  }
}
if (!arquivos.includes(`${SAIDA}/sertao.html`)) problemas.push('o build nao tem sertao.html');
if (problemas.length > 0) { console.error(`build:sertao REPROVADO\n${problemas.join('\n')}`); process.exit(1); }
console.log(`build:sertao OK — ${arquivos.length} arquivos, ${(arquivos.reduce((s, a) => s + statSync(a).size, 0) / 1048576).toFixed(1)} MiB, nada do visual antigo.`);
