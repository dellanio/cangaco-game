'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const registro = require('../../assets/base/stonemason/pixel-pintado-previa.json');
const { retanguloDoCanvas } = require('./_canvas');
async function roteiro({ page, estado, afirmar, capturar }) {
  const base = new URL(page.url()).origin;
  const dir = process.env.CANGACO_EVIDENCIA_DIR ?? 'test-output';
  fs.mkdirSync(dir, { recursive: true });
  const evidence = [];
  for (const [nome, direcao, acao] of [['pedreiro-andar-n', 'n', 'andar'], ['pedreiro-oficio-s', 's', 'trabalhar'], ['pedreiro-oficio', 'l', 'trabalhar'], ['pedreiro-oficio-se', 'se', 'trabalhar'], ['pedreiro-oficio-ne', 'ne', 'trabalhar'], ['pedreiro-oficio-n', 'n', 'trabalhar']]) {
    const pos = JSON.parse(fs.readFileSync('test-output/ciclos-oito-' + nome + '.json', 'utf8'));
    const url = base + '/?pausado&semNevoa&arte=pintada&depuracao=stonemason&unidadesPiloto=1&pedreiroPixelPintado=1&cenarioUnidades=' + nome;
    await page.goto(url); await page.waitForFunction(() => window.__cangaco?.pronto);
    const frames = new Set(); let contato; let unit;
    for (let i = 0; i < 80; i++) {
      await page.evaluate(() => window.__cangaco.avancar(1)); await page.waitForTimeout(60);
      const u = (await estado()).unidadesRenderizadas.find(u => u.id === pos.id);
      if (u?.animacao === acao && u.direcao === direcao) {
        unit = u;
        const pintado = acao === 'andar' || registro.states.trabalhar.includes(direcao);
        afirmar((u.sprite === 'unidade:stonemason:pixel-pintado') === pintado, nome + ': atlas corresponde a qualificacao registrada');
        frames.add(u.frame);
        if (u.frame.endsWith('/0003') && !contato) {
          contato = u;
          for (const zoom of [.5, 1, 2]) {
            const rect = await retanguloDoCanvas(page);
            await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
            for (let n = 0; n < 12 && (await estado()).camera.zoom !== zoom; n++) {
              await page.mouse.wheel(0, (await estado()).camera.zoom > zoom ? 200 : -200); await page.waitForTimeout(80);
            }
            afirmar((await estado()).camera.zoom === zoom, nome + ': zoom ' + zoom);
            await page.evaluate(p => window.__cangaco.fixarCamera({ scrollX: (p.gx + .5) * 64 - p.w / 2, scrollY: (p.gy + .5) * 64 - p.h / 2 }), { gx: u.gxDesenhado, gy: u.gyDesenhado, w: rect.width, h: rect.height });
            await page.waitForTimeout(100);
            const file = await capturar(nome + '-contato-zoom-' + zoom);
            fs.copyFileSync(file, path.join(dir, path.basename(file)));
          }
        }
      }
      if (frames.size === 8 && contato) break;
    }
    afirmar(frames.size === 8 && contato, nome + ': oito indices reais e contato capturado');
    evidence.push({ nome, frames: [...frames], contato, unit });
    await page.keyboard.press('p'); await page.waitForTimeout(400); await page.keyboard.press('p');
    afirmar((await estado()).tick > pos.tick, nome + ': avanca despausado');
  }
  await page.goto(base + '/?pausado&semNevoa'); await page.waitForFunction(() => window.__cangaco?.pronto);
  afirmar(!(await estado()).unidadesRenderizadas.some(u => u.sprite.includes('pixel-pintado')), 'URL normal preservada');
  fs.writeFileSync(path.join(dir, 'pedreiro-pixel-vistas-runtime.json'), JSON.stringify(evidence, null, 2));
}
module.exports = { roteiro };
