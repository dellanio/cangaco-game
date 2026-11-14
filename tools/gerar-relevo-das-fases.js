// Emite data/maps/<id-da-fase>.relevo.json para as dez fases da campanha, com o MESMO codigo do relevo
// da escaramuca (tools/gerar-mapa.js, montarRelevo). Altura so de render: a sim nunca le.
// A semente e a da fase; amplitude e celula do ruido podem variar por fase (data/relevo.json, geracao.porFase):
// o sertao alto (Soledade, Boqueirao) e mais acidentado que a varzea do litoral (Santa Rita, Cabedelo).
const fs = require('fs');
const path = require('path');
const { montarRelevo, serializarRelevo, declivesForaDoLimite, DIGITOS_DO_RELEVO } = require('./gerar-mapa.js');
const RAIZ = path.join(__dirname, '..');
const RELEVO = require(path.join(RAIZ, 'data', 'relevo.json'));
const DIR = path.join(RAIZ, 'data', 'campanha');

function relevoDaFase(fase) {
  const { porFase = {}, ...base } = RELEVO.geracao;
  const cfg = { ...base, ...(porFase[fase.id] || {}), semente: fase.semente };
  const grade = fase.mapa.linhas.map((l) => [...l].map((ch) => fase.mapa.legenda[ch]));
  const { largura, altura, h } = montarRelevo(grade, cfg);
  if (declivesForaDoLimite(h, grade, cfg).length) throw new Error(`${fase.id}: declive fora do limite`);
  const linhas = [];
  for (let vy = 0; vy < altura; vy++) { let s = ''; for (let vx = 0; vx < largura; vx++) s += DIGITOS_DO_RELEVO[h[vy * largura + vx]]; linhas.push(s); }
  return { id: fase.id, _doc: 'Altura SO DE RENDER da fase. EMITIDO por tools/gerar-relevo-das-fases.js a partir de data/relevo.json (geracao, porFase) e das linhas da fase; nao edite a mao. sim/ nunca le este arquivo.', gerador: 'tools/gerar-relevo-das-fases.js', mapa: `data/campanha/${fase.id}.json`, semente: cfg.semente, largura, altura, linhas };
}
module.exports = { relevoDaFase };
if (require.main === module) {
  for (const f of fs.readdirSync(DIR).filter((n) => /^fase-\d\d-.*\.json$/.test(n)).sort()) {
    const fase = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
    const arq = relevoDaFase(fase);
    fs.writeFileSync(path.join(RAIZ, 'data', 'maps', `${fase.id}.relevo.json`), serializarRelevo(arq));
    const hs = arq.linhas.join('').split('').map((c) => DIGITOS_DO_RELEVO.indexOf(c));
    console.log(fase.id, arq.largura + 'x' + arq.altura, 'altura max', Math.max(...hs));
  }
}
