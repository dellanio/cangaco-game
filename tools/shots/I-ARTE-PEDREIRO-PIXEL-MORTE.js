'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const { retanguloDoCanvas } = require('./_canvas');
async function roteiro({ page, estado, afirmar, capturar }) {
  const base = new URL(page.url()).origin;
  const dir = process.env.CANGACO_EVIDENCIA_DIR ?? 'test-output'; fs.mkdirSync(dir, { recursive: true });
  const evidencia = [];
  for (const d of ['s', 'l', 'se', 'o', 'so', 'n']) {
    const nome = 'pedreiro-morte-' + d;
    const pos = JSON.parse(fs.readFileSync('test-output/ciclos-oito-' + nome + '.json', 'utf8'));
    await page.goto(base + '/?pausado&semNevoa&arte=pintada&depuracao=stonemason&unidadesPiloto=1&pedreiroPixelPintado=1&cenarioUnidades=' + nome);
    await page.waitForFunction(() => window.__cangaco?.pronto);
    const frames = new Set(); const capturados = new Set(); let ultimo;
    for (let i = 0; i < 24; i++) {
      await page.evaluate(() => window.__cangaco.avancar(1)); await page.waitForTimeout(60);
      const e = await estado(); const m = e.mortesRenderizadas.find(m => m.id === pos.id);
      afirmar(!e.unidadesRenderizadas.some(u => u.id === pos.id), nome + ': corpo fora da lista viva');
      if (m) {
        ultimo = m; frames.add(m.frame);
        afirmar(m.direcao === d, nome + ': direcao real');
        afirmar((m.sprite === 'unidade:stonemason:pixel-pintado') === (d !== 'n'), nome + ': piloto ou fallback correto');
        afirmar(m.escalaDeExibicao === (d === 'n' ? 1 : .5), nome + ': escala correta');
        afirmar(m.espelhado === ['o', 'so'].includes(d), nome + ': espelho integral');
        if (['s', 'l', 'se'].includes(d) && [3, 7].includes(m.quadro) && !capturados.has(m.quadro)) {
          capturados.add(m.quadro);
          for (const zoom of (m.quadro === 3 ? [.5, 1, 2] : [2])) {
            const rect = await retanguloDoCanvas(page);
            await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
            for (let n = 0; n < 12 && (await estado()).camera.zoom !== zoom; n++) {
              await page.mouse.wheel(0, (await estado()).camera.zoom > zoom ? 200 : -200); await page.waitForTimeout(80);
            }
            afirmar((await estado()).camera.zoom === zoom, nome + ': zoom ' + zoom);
            await page.evaluate(p => window.__cangaco.fixarCamera({ scrollX: (p.gx + .5) * 64 - p.w / 2, scrollY: (p.gy + .5) * 64 - p.h / 2 }), { ...pos, w: rect.width, h: rect.height });
            await page.waitForTimeout(100);
            const file = await capturar(nome + '-quadro-' + m.quadro + '-zoom-' + zoom); fs.copyFileSync(file, path.join(dir, path.basename(file)));
          }
        }
      }
    }
    afirmar(frames.size === 12, nome + ':12indices reais');
    afirmar(!(await estado()).mortesRenderizadas.some(m => m.id === pos.id), nome + ': removeu corpo');
    await page.evaluate(() => window.__cangaco.avancar(8)); await page.waitForTimeout(80);
    afirmar(!(await estado()).mortesRenderizadas.some(m => m.id === pos.id), nome + ': nao reiniciou nem reapareceu');
    evidencia.push({ nome, frames: [...frames], ultimo });
  }
  await page.goto(base + '/?pausado&semNevoa'); await page.waitForFunction(() => window.__cangaco?.pronto);
  afirmar(!(await estado()).unidadesRenderizadas.some(u => u.sprite.includes('pixel-pintado')), 'URL normal preservada');
  fs.writeFileSync(path.join(dir, 'pedreiro-mortes-runtime.json'), JSON.stringify(evidencia, null, 2));
}
module.exports = { roteiro };
