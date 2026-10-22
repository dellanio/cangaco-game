const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const { retanguloDoCanvas, pontoDoTileNaTela, pontoParaApertar } = require('./_canvas');
async function roteiro({ page, estado, afirmar, capturar }) {
  const base = new URL(page.url()).origin;
  const dir = process.env.CANGACO_EVIDENCIA_DIR ?? 'test-output';
  fs.mkdirSync(dir, { recursive: true });
  const query = '/?pausado&semNevoa&arte=pintada&depuracao=farmer&unidadesPiloto=1&roceiroPintado=1&cenarioUnidades=';
  const evidence = { walks: [], idle: [] };
  for (const [direction, novo] of [['l', true], ['o', true], ['l', false], ['o', false]]) {
    const url = base + (novo ? query : query.replace('&roceiroPintado=1', '')) + 'roceiro-andar-' + direction;
    await page.goto(url); await page.waitForFunction(() => window.__cangaco?.pronto);
    afirmar((await estado()).unidadesRenderizadas.some(u => u.id === 'roceiro'), 'camera inicial mostra Roceiro sem centralizacao do roteiro');
    if (novo) afirmar((await page.locator('#estado-pilotos-unidades').innerText()).includes('Semear, carga e outras vistas continuam atuais'), 'limites explicitos');
    const seen = new Set(); const motion = []; const rect = await retanguloDoCanvas(page);
    await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
    for (let n = 0; n < 12 && (await estado()).camera.zoom !== 2; n++) {
      await page.mouse.wheel(0, -200); await page.waitForTimeout(80);
    }
    const pos = JSON.parse(fs.readFileSync('test-output/ciclos-oito-roceiro-andar-' + direction + '.json', 'utf8'));
    await page.evaluate(p => window.__cangaco.fixarCamera({ scrollX: (p.gx + .5) * 64 - p.w / 2, scrollY: (p.gy + .5) * 64 - p.h / 2 }), { ...pos, w: rect.width, h: rect.height });
    await page.waitForTimeout(120);
    let triplo = false;
    for (let i = 0; i < 100 && seen.size < 8; i++) {
      await page.evaluate(() => window.__cangaco.avancar(1)); await page.waitForTimeout(60);
      const u = (await estado()).unidadesRenderizadas.find(u => u.id === 'roceiro');
      if (u?.animacao !== 'andar' || u.direcao !== direction) continue;
      afirmar((u.sprite === 'unidade:farmer:roceiro-pintado') === novo, 'textura segundo opt-in');
      if (seen.has(u.frame)) continue;
      seen.add(u.frame);
      for (const zoom of u.frame.endsWith('/0006') ? [.5, 1, 2] : [2]) {
        await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
        for (let n = 0; n < 12 && (await estado()).camera.zoom !== zoom; n++) {
          await page.mouse.wheel(0, (await estado()).camera.zoom > zoom ? 200 : -200); await page.waitForTimeout(80);
        }
        afirmar((await estado()).camera.zoom === zoom, 'zoom solicitado');
        await page.evaluate(p => window.__cangaco.fixarCamera({ scrollX: (p.gx + .5) * 64 - p.w / 2, scrollY: (p.gy + .5) * 64 - p.h / 2 }), { gx: u.gxDesenhado, gy: u.gyDesenhado, w: rect.width, h: rect.height });
        await page.mouse.move(12, 12); await page.waitForTimeout(100);
        const file = await capturar('roceiro-andar-' + direction + (novo ? '-pintado-' : '-atual-') + u.frame.split('/').pop() + '-zoom-' + zoom);
        const dest = path.join(dir, path.basename(file)); fs.copyFileSync(file, dest);
        if (zoom === 2) motion.push({ frame: u.frame, file: dest, unit: (await estado()).unidadesRenderizadas.find(u => u.id === 'roceiro') });
      }
      if (u.frame.endsWith('/0006')) triplo = true;
    }
    afirmar(seen.size === 8 && triplo, 'oito quadros e pose7 nos tres zooms: ' + direction);
    evidence.walks.push({ direction, novo, frames: [...seen], motionFiles: motion });
    const tickAntes = (await estado()).tick;
    await page.keyboard.press('p'); await page.waitForTimeout(350); await page.keyboard.press('p');
    afirmar((await estado()).tick > tickAntes, 'sim avanca despausada');
    // Reinicia a mesma rota para pausar cedo, antes da chegada ao campo.
    await page.goto(url); await page.waitForFunction(() => window.__cangaco?.pronto);
    await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
    for (let n = 0; n < 12 && (await estado()).camera.zoom !== 2; n++) {
      await page.mouse.wheel(0, -200); await page.waitForTimeout(80);
    }
    await page.evaluate(p => window.__cangaco.fixarCamera({ scrollX: (p.gx + .5) * 64 - p.w / 2, scrollY: (p.gy + .5) * 64 - p.h / 2 }), { ...pos, w: rect.width, h: rect.height });
    await page.evaluate(() => window.__cangaco.avancar(3)); await page.waitForTimeout(120);
    // Pausar a casa e uma acao real de UI: o civil para fora, sem fabricar FSM.
    const e = await estado(); const casa = e.prediosDoEstado['f1'];
    const pontoCasa = pontoDoTileNaTela(rect, { gx: casa.gx + 1, gy: casa.gy + 2 }, e.camera, 64);
    await page.mouse.click(pontoCasa.x, pontoCasa.y); await page.waitForTimeout(100);
    afirmar(await page.locator('#painel-predio [data-pausar]').count() === 1, 'fazenda selecionada');
    const botao = await pontoParaApertar(page, '#painel-predio [data-pausar]');
    await page.keyboard.press('p'); await page.mouse.move(botao.x, botao.y);
    await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up();
    await page.waitForTimeout(100); await page.keyboard.press('p');
    await page.evaluate(() => window.__cangaco.avancar(2)); await page.waitForTimeout(100);
    afirmar((await estado()).prediosDoEstado['f1'].pausado, 'pausa real da fazenda');
    for (const zoom of [.5, 1, 2]) {
      await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
      for (let n = 0; n < 12 && (await estado()).camera.zoom !== zoom; n++) {
        await page.mouse.wheel(0, (await estado()).camera.zoom > zoom ? 200 : -200); await page.waitForTimeout(80);
      }
      const parado = (await estado()).unidadesRenderizadas.find(u => u.id === 'roceiro');
      if (parado?.animacao !== 'parado' || parado.direcao !== direction) {
        fs.writeFileSync(path.join(dir, 'repouso-diagnostico.json'), JSON.stringify({ direction, novo, zoom, parado, casa: (await estado()).prediosDoEstado['f1'], tick: (await estado()).tick, sim: await page.evaluate(() => JSON.parse(window.__cangacoPartida.estadoSerializado()).unidades.porId['roceiro']) }, null, 2));
        await capturar('roceiro-repouso-diagnostico');
      }
      afirmar(parado?.animacao === 'parado' && parado.direcao === direction, 'repouso no rumo da caminhada');
      afirmar((parado.sprite === 'unidade:farmer:roceiro-pintado') === novo, 'repouso segundo opt-in');
      await page.evaluate(p => window.__cangaco.fixarCamera({ scrollX: (p.gx + .5) * 64 - p.w / 2, scrollY: (p.gy + .5) * 64 - p.h / 2 }), { gx: parado.gxDesenhado, gy: parado.gyDesenhado, w: rect.width, h: rect.height });
      await page.mouse.move(12, 12); await page.waitForTimeout(100);
      const file = await capturar('roceiro-repouso-' + direction + (novo ? '-pintado-' : '-atual-') + zoom);
      const dest = path.join(dir, path.basename(file)); fs.copyFileSync(file, dest);
      evidence.idle.push({ direction, novo, zoom, file: dest });
    }
    const retomar = await pontoParaApertar(page, '#painel-predio [data-pausar]');
    await page.mouse.move(retomar.x, retomar.y); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up();
    let trabalho;
    for (let n = 0; n < 100; n++) {
      await page.evaluate(() => window.__cangaco.avancar(1)); await page.waitForTimeout(30);
      trabalho = (await estado()).unidadesRenderizadas.find(u => u.id === 'roceiro');
      if (trabalho?.animacao === 'semear') break;
    }
    afirmar(trabalho?.animacao === 'semear' && trabalho.sprite !== 'unidade:farmer:roceiro-pintado', 'oficio real preserva ciclo legado inteiro');
    const file = await capturar('roceiro-semear-atual-' + direction + (novo ? '-com-piloto' : '-sem-piloto'));
    fs.copyFileSync(file, path.join(dir, path.basename(file)));

  }
  await page.goto(base + '/?pausado&semNevoa&unidadesPiloto=1&pedreiroPixelPintado=1&cenarioUnidades=pedreiro-oficio');
  await page.waitForFunction(() => window.__cangaco?.pronto);
  await page.evaluate(() => window.__cangaco.avancar(2)); await page.waitForTimeout(100);
  afirmar((await estado()).unidadesRenderizadas.some(u => u.sprite === 'unidade:stonemason:pixel-pintado'), 'Pedreiro preservado');
  await page.goto(base + '/?pausado&semNevoa'); await page.waitForFunction(() => window.__cangaco?.pronto);
  afirmar(!(await estado()).unidadesRenderizadas.some(u => u.sprite.includes('roceiro-pintado')), 'URL normal preservada');
  afirmar(await page.locator('#estado-pilotos-unidades').count() === 0, 'sem painel DEV na URL normal');
  fs.writeFileSync(path.join(dir, 'roceiro-runtime.json'), JSON.stringify(evidence, null, 2));
}
module.exports = { roteiro };





