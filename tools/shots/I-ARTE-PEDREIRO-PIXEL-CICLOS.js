'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const { retanguloDoCanvas } = require('./_canvas');

async function roteiro({ page, estado, afirmar, capturar }) {
  const base = new URL(page.url()).origin;
  const dir = process.env.CANGACO_EVIDENCIA_DIR ?? 'test-output';
  fs.mkdirSync(dir, { recursive: true });
  const evidence = [];
  for (const [nome, direcao] of [['pedreiro-andar', 'l'], ['pedreiro-andar-oeste', 'o']]) {
    const pos = JSON.parse(fs.readFileSync('test-output/ciclos-oito-' + nome + '.json', 'utf8'));
    const url = base + '/?pausado&semNevoa&arte=pintada&depuracao=stonemason&unidadesPiloto=1&pedreiroPixelPintado=1&cenarioUnidades=' + nome;
    await page.goto(url); await page.waitForFunction(() => window.__cangaco?.pronto);
    afirmar((await page.locator('#estado-pilotos-unidades').innerText()).includes('Ofício N/NE/NO, caminhada NE/NO e morte N/NE/NO continuam antigos'), 'limite da previa explicito');
    const frames = new Set(); let unit;
    for (let i = 0; i < 45; i++) {
      await page.evaluate(() => window.__cangaco.avancar(1)); await page.waitForTimeout(60);
      const u = (await estado()).unidadesRenderizadas.find(u => u.id === pos.id);
      if (u?.animacao === 'andar' && u.direcao === direcao) {
        unit = u;
        afirmar(u.sprite === 'unidade:stonemason:pixel-pintado', 'caminhada usa atlas pintado');
        afirmar(u.espelhado === (direcao === 'o'), 'espelho integral corresponde ao sentido');
        frames.add(u.frame);
      }
      if (frames.size === 8) break;
    }
    afirmar(frames.size === 8, nome + ': oito quadros realmente observados');
    afirmar(Math.round(unit.corpoPx.x1 - unit.corpoPx.x0) === 96, 'canvas192 em densidade2');
    evidence.push({ nome, frames: [...frames], unit });
    // Reinicia o mesmo save para capturar o andar, sem mutar o GameState no render.
    await page.goto(url); await page.waitForFunction(() => window.__cangaco?.pronto);
    await page.evaluate(() => window.__cangaco.avancar(3)); await page.waitForTimeout(100);
    for (const zoom of [.5, 1, 2]) {
      const rect = await retanguloDoCanvas(page);
      await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
      for (let n = 0; n < 12 && (await estado()).camera.zoom !== zoom; n++) {
        await page.mouse.wheel(0, (await estado()).camera.zoom > zoom ? 200 : -200); await page.waitForTimeout(80);
      }
      afirmar((await estado()).camera.zoom === zoom, 'zoom ' + zoom);
      await page.evaluate(p => window.__cangaco.fixarCamera({ scrollX: (p.gx + .5) * 64 - p.w / 2, scrollY: (p.gy + .5) * 64 - p.h / 2 }), { ...pos, w: rect.width, h: rect.height });
      await page.waitForTimeout(100);
      const file = await capturar(nome + '-zoom-' + zoom);
      fs.copyFileSync(file, path.join(dir, path.basename(file)));
    }
    await page.keyboard.press('p'); await page.waitForTimeout(400); await page.keyboard.press('p');
    afirmar((await estado()).tick > pos.tick, 'simulacao avanca despausada');
  }
  await page.goto(base + '/?pausado&semNevoa&arte=pintada&depuracao=stonemason&unidadesPiloto=1&pedreiroPixelPintado=1&cenarioUnidades=pedreiro-oficio');
  await page.waitForFunction(() => window.__cangaco?.pronto);
  await page.evaluate(() => window.__cangaco.avancar(2)); await page.waitForTimeout(100);
  const id = JSON.parse(fs.readFileSync('test-output/ciclos-oito-pedreiro-oficio.json', 'utf8')).id;
  const u = (await estado()).unidadesRenderizadas.find(u => u.id === id);
  afirmar(u.animacao === 'trabalhar' && u.sprite === 'unidade:stonemason:pixel-pintado', 'oficio leste usa ciclo pintado completo');
  const posS = JSON.parse(fs.readFileSync('test-output/ciclos-oito-pedreiro-oficio-s.json', 'utf8'));
  const urlS = base + '/?pausado&semNevoa&arte=pintada&depuracao=stonemason&unidadesPiloto=1&pedreiroPixelPintado=1&cenarioUnidades=pedreiro-oficio-s';
  await page.goto(urlS); await page.waitForFunction(() => window.__cangaco?.pronto);
  const framesS = new Set();
  for (let i = 0; i < 40; i++) {
    await page.evaluate(() => window.__cangaco.avancar(1)); await page.waitForTimeout(60);
    const unit = (await estado()).unidadesRenderizadas.find(u => u.id === posS.id);
    afirmar(unit.animacao === 'trabalhar' && unit.direcao === 's', 'oficio real orientado ao sul');
    afirmar(unit.sprite === 'unidade:stonemason:pixel-pintado', 'oficio sul usa atlas novo');
    framesS.add(unit.frame);
    if (framesS.size === 8) break;
  }
  afirmar(framesS.size === 8, 'oficio sul observa oito quadros reais');
  evidence.push({ nome: 'pedreiro-oficio-s', frames: [...framesS] });
  for (const zoom of [.5, 1, 2]) {
    const rect = await retanguloDoCanvas(page);
    await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
    for (let n = 0; n < 12 && (await estado()).camera.zoom !== zoom; n++) {
      await page.mouse.wheel(0, (await estado()).camera.zoom > zoom ? 200 : -200); await page.waitForTimeout(80);
    }
    afirmar((await estado()).camera.zoom === zoom, 'oficio zoom ' + zoom);
    await page.evaluate(p => window.__cangaco.fixarCamera({ scrollX: (p.gx + .5) * 64 - p.w / 2, scrollY: (p.gy + .5) * 64 - p.h / 2 }), { ...posS, w: rect.width, h: rect.height });
    await page.waitForTimeout(100);
    const file = await capturar('pedreiro-oficio-s-zoom-' + zoom);
    fs.copyFileSync(file, path.join(dir, path.basename(file)));
  }
  await page.goto(base + '/?pausado&semNevoa'); await page.waitForFunction(() => window.__cangaco?.pronto);
  afirmar(!(await estado()).unidadesRenderizadas.some(u => u.sprite.includes('pixel-pintado')), 'URL normal nao ativa nova arte');
  afirmar(await page.locator('#estado-pilotos-unidades').count() === 0, 'URL normal sem painel DEV');
  fs.writeFileSync(path.join(dir, 'pedreiro-pixel-runtime.json'), JSON.stringify(evidence, null, 2));
}
module.exports = { roteiro };
