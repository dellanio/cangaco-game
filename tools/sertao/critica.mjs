// Escreve o critica.md de cada rodada do recorte a partir do critica.json dela: a nota, o sinal que a sustenta e o pior defeito.
//   node tools/sertao/critica.mjs [docs/propostas/evidencias/recorte]
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const pasta = process.argv[2] ?? 'docs/propostas/evidencias/recorte';
const NOTAS = ['silhueta', 'materiais', 'luz', 'legibilidade', 'assentamento', 'identidade', 'vida'];
for (const rodada of readdirSync(pasta).filter((n) => /^rodada-\d+$/.test(n)).sort()) {
  const linhas = [`# Crítica da ${rodada.replace('-', ' ')}`, ''];
  for (const situacao of ['vila', 'luta']) {
    const arquivo = path.join(pasta, rodada, situacao, 'critica.json');
    if (!existsSync(arquivo)) continue;
    const { resumo, vistas } = JSON.parse(readFileSync(arquivo, 'utf8'));
    linhas.push(`## ${situacao === 'vila' ? 'A vila que trabalha' : 'A luta do bando'}`, '', resumo, '', `| Vista | ${NOTAS.join(' | ')} | Sinal na imagem | Pior defeito | Onde |`, `|---|${NOTAS.map(() => '---:').join('|')}|---|---|---|`);
    for (const [nome, v] of Object.entries(vistas)) linhas.push(`| ${nome.replace('.jpg', '')} | ${NOTAS.map((n) => v.notas[n]).join(' | ')} | ${v.sinal} | ${v.piorDefeito} | ${v.onde} |`);
    linhas.push('');
  }
  writeFileSync(path.join(pasta, rodada, 'critica.md'), `${linhas.join('\n').trimEnd()}\n`);
  console.log(`critica: ${rodada}`);
}
