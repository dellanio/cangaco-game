'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const { retanguloDoCanvas } = require('./_canvas');

async function roteiro({ page, estado, afirmar, capturar }) {
  const base = new URL(page.url()).origin;
  const dir = process.env.CANGACO_EVIDENCIA_DIR ?? 'test-output';
  fs.mkdirSync(dir, { recursive: true });
  const pos = JSON.parse(fs.readFileSync('test-output/ciclos-oito-cabra-combate-s.json', 'utf8'));
  const query = '/?pausado&semNevoa&arte=pintada&depuracao=militia&unidadesPiloto=1&cabraPintado=1&cenarioUnidades=';
  const url = base + query + 'cabra-combate-s';
  await page.goto(url); await page.waitForFunction(() => window.__cangaco?.pronto);
  afirmar((await page.locator('#estado-pilotos-unidades').innerText()).includes('Caminhada e outras vistas continuam'), 'limites da previa explicitos');
  const motionFiles = [];
  const inicial = await retanguloDoCanvas(page);
  await page.mouse.move(inicial.left + inicial.width / 2, inicial.top + inicial.height / 2);
  for (let n = 0; n < 12 && (await estado()).camera.zoom !== 2; n++) {
    await page.mouse.wheel(0, -200); await page.waitForTimeout(80);
  }
  afirmar((await estado()).camera.zoom === 2, 'GIF no mesmo zoom2 do jogo');
  await page.evaluate(p => window.__cangaco.fixarCamera({ scrollX: (p.gx + .5) * 64 - p.w / 2, scrollY: (p.gy + .5) * 64 - p.h / 2 }), { ...pos, w: inicial.width, h: inicial.height });
  await page.mouse.move(12, 12); await page.waitForTimeout(100);
  const frames = new Set();
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => window.__cangaco.avancar(1)); await page.waitForTimeout(80);
    const u = (await estado()).unidadesRenderizadas.find(u => u.id === pos.id);
    afirmar(u?.animacao === 'atacar' && u.direcao === 's', 'combate real permanece frontal');
    afirmar(u.sprite === 'unidade:militia:cabra-pintado', 'ataque usa novo atlas');
    afirmar(Math.round(u.corpoPx.x1 - u.corpoPx.x0) === 160, 'canvas320 em densidade2');
    if (!frames.has(u.frame)) {
      frames.add(u.frame);
      const file = await capturar('cabra-ataque-quadro-' + u.frame.split('/').pop());
      fs.copyFileSync(file, path.join(dir, path.basename(file)));
      motionFiles.push({ frame: u.frame, file: path.join(dir, path.basename(file)) });
    }
    if (frames.size === 8) break;
  }
  afirmar(frames.size === 8, 'oito quadros reais de ataque observados');
  const evidence = { frames: [...frames], motionFiles, captures: [] };
  for (const novo of [true, false]) {
    await page.goto(novo ? url : url.replace('&cabraPintado=1', ''));
    await page.waitForFunction(() => window.__cangaco?.pronto);
    await page.evaluate(() => window.__cangaco.avancar(5)); await page.waitForTimeout(100);
    for (const zoom of [.5, 1, 2]) {
      const rect = await retanguloDoCanvas(page);
      await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
      for (let n = 0; n < 12 && (await estado()).camera.zoom !== zoom; n++) {
        await page.mouse.wheel(0, (await estado()).camera.zoom > zoom ? 200 : -200); await page.waitForTimeout(80);
      }
      afirmar((await estado()).camera.zoom === zoom, 'zoom ' + zoom);
      await page.evaluate(p => window.__cangaco.fixarCamera({ scrollX: (p.gx + .5) * 64 - p.w / 2, scrollY: (p.gy + .5) * 64 - p.h / 2 }), { ...pos, w: rect.width, h: rect.height });
      await page.mouse.move(12, 12); await page.waitForTimeout(120);
      const u = (await estado()).unidadesRenderizadas.find(u => u.id === pos.id);
      afirmar(novo ? u.sprite === 'unidade:militia:cabra-pintado' : u.sprite !== 'unidade:militia:cabra-pintado', 'atlas correspondente a opcao');
      const file = await capturar('cabra-' + (novo ? 'pintado' : 'atual') + '-zoom-' + zoom);
      fs.copyFileSync(file, path.join(dir, path.basename(file)));
      evidence.captures.push({ novo, zoom, file, unit: u });
    }
  }
  await page.goto(base + query + 'cabra-andar-s'); await page.waitForFunction(() => window.__cangaco?.pronto);
  await page.evaluate(() => window.__cangaco.avancar(3)); await page.waitForTimeout(120);
  let u = (await estado()).unidadesRenderizadas.find(u => u.id === pos.id);
  afirmar(u.animacao === 'andar' && u.sprite !== 'unidade:militia:cabra-pintado', 'caminhada usa fallback inteiro');
  const antes = (await estado()).tick;
  await page.keyboard.press('p'); await page.waitForTimeout(400); await page.keyboard.press('p');
  afirmar((await estado()).tick > antes, 'jogo despausado avanca');
  for (let i = 0; i < 120; i++) {
    await page.evaluate(() => window.__cangaco.avancar(1)); await page.waitForTimeout(30);
    u = (await estado()).unidadesRenderizadas.find(u => u.id === pos.id);
    if (u.animacao === 'parado') break;
  }
  afirmar(u.animacao === 'parado' && u.sprite === 'unidade:militia:cabra-pintado', 'repouso sul usa base pintada');
  const idleFile = await capturar('cabra-repouso'); fs.copyFileSync(idleFile, path.join(dir, path.basename(idleFile)));
  evidence.walks = [];
  for (const [direction, novo] of [['l', true], ['o', true], ['l', false], ['o', false]]) {
    const walkUrl = base + (novo ? query : query.replace('&cabraPintado=1', '')) + 'cabra-andar-' + direction;
    await page.goto(walkUrl); await page.waitForFunction(() => window.__cangaco?.pronto);
    const seen = new Set(); const motion = []; let triplo = false;
    const rect = await retanguloDoCanvas(page);
    await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
    for (let n = 0; n < 12 && (await estado()).camera.zoom !== 2; n++) {
      await page.mouse.wheel(0, -200); await page.waitForTimeout(80);
    }
    for (let i = 0; i < 80 && seen.size < 8; i++) {
      await page.evaluate(() => window.__cangaco.avancar(1)); await page.waitForTimeout(60);
      const u = (await estado()).unidadesRenderizadas.find(u => u.id === pos.id);
      if (u?.animacao !== 'andar' || u.direcao !== direction) continue;
      afirmar((u.sprite === 'unidade:militia:cabra-pintado') === novo, 'perfil ' + direction + ': atlas conforme opcao');
      if (seen.has(u.frame)) continue;
      seen.add(u.frame);
      for (const zoom of u.frame.endsWith('/0006') ? [.5, 1, 2] : [2]) {
        await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
        for (let n = 0; n < 12 && (await estado()).camera.zoom !== zoom; n++) {
          await page.mouse.wheel(0, (await estado()).camera.zoom > zoom ? 200 : -200); await page.waitForTimeout(80);
        }
        afirmar((await estado()).camera.zoom === zoom, 'perfil ' + direction + ': zoom ' + zoom);
        await page.evaluate(p => window.__cangaco.fixarCamera({ scrollX: (p.gx + .5) * 64 - p.w / 2, scrollY: (p.gy + .5) * 64 - p.h / 2 }), { gx: u.gxDesenhado, gy: u.gyDesenhado, w: rect.width, h: rect.height });
        await page.mouse.move(12, 12); await page.waitForTimeout(100);
        const file = await capturar('cabra-andar-' + direction + (novo ? '-pintado-' : '-atual-') + u.frame.split('/').pop() + '-zoom-' + zoom);
        const dest = path.join(dir, path.basename(file)); fs.copyFileSync(file, dest);
        if (zoom === 2) motion.push({ frame: u.frame, file: dest });
      }
      if (u.frame.endsWith('/0006')) triplo = true;
    }
    afirmar(seen.size === 8 && triplo, 'perfil ' + direction + ': oito indices e pose7 nos tres zooms');
    evidence.walks.push({ direction, novo, frames: [...seen], motionFiles: motion });
    const tickAntes = (await estado()).tick;
    await page.keyboard.press('p'); await page.waitForTimeout(350); await page.keyboard.press('p');
    afirmar((await estado()).tick > tickAntes, 'perfil ' + direction + ': passo despausado');
  }
  await page.goto(base + '/?pausado&semNevoa&unidadesPiloto=1&pedreiroPixelPintado=1&cenarioUnidades=pedreiro-oficio');
  await page.waitForFunction(() => window.__cangaco?.pronto);
  await page.evaluate(() => window.__cangaco.avancar(2)); await page.waitForTimeout(100);
  afirmar((await estado()).unidadesRenderizadas.some(u => u.sprite === 'unidade:stonemason:pixel-pintado'), 'piloto anterior do Pedreiro preservado');
  await page.goto(base + '/?pausado&semNevoa'); await page.waitForFunction(() => window.__cangaco?.pronto);
  afirmar(!(await estado()).unidadesRenderizadas.some(u => u.sprite.includes('cabra-pintado')), 'URL normal nao ativa atlas');
  afirmar(await page.locator('#estado-pilotos-unidades').count() === 0, 'URL normal sem painel DEV');
  fs.writeFileSync(path.join(dir, 'cabra-runtime.json'), JSON.stringify(evidence, null, 2));
}
module.exports = { roteiro };

