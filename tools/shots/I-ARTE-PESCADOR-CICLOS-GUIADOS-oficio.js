const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const { retanguloDoCanvas } = require('./_canvas');
async function roteiro({ page, estado, afirmar, capturar }) {
  const base = new URL(page.url()).origin;
  const dir = process.env.CANGACO_EVIDENCIA_DIR ?? 'test-output';
  fs.mkdirSync(dir, { recursive: true });
  const evidence = { work: [] };
  for (const novo of [true, false]) {
    await page.goto(base + '/?pausado&semNevoa&arte=pintada&depuracao=fisherman&unidadesPiloto=1' + (novo ? '&pescadorPintado=1' : '') + '&cenarioUnidades=pescador-oficio-so');
    await page.waitForFunction(() => window.__cangaco?.pronto);
    const rect = await retanguloDoCanvas(page);
    afirmar((await estado()).unidadesRenderizadas.some(u => u.id === 'pescador'), 'foco inicial no Pescador');
    for(let n=0;n<8 && !(await estado()).unidadesRenderizadas.some(u=>u.id==='pescador' && u.direcao==='so');n++){await page.evaluate(()=>window.__cangaco.avancar(1));await page.waitForTimeout(80);}
    const seen = new Set(); const frames = [];
    for (let n = 0; n < 40 && seen.size < 8; n++) {
      const e = await estado(); const u = e.unidadesRenderizadas.find(a => a.id === 'pescador');
      afirmar(u?.animacao === 'trabalhar' && u.direcao === 'so', 'tarefa real de pesca SO');
      afirmar((u.sprite === 'unidade:fisherman:pescador-pintado') === novo, 'textura segundo opt-in');
      if (!seen.has(u.frame)) {
        seen.add(u.frame);
        for (const zoom of u.frame.endsWith('/0004') || u.frame.endsWith('/0006') ? [.5, 1, 2] : [2]) {
          await page.mouse.move(rect.left + rect.width / 2, rect.top + rect.height / 2);
          for (let k = 0; k < 12 && (await estado()).camera.zoom !== zoom; k++) {
            await page.mouse.wheel(0, (await estado()).camera.zoom > zoom ? 200 : -200); await page.waitForTimeout(70);
          }
          afirmar((await estado()).camera.zoom === zoom, 'zoom solicitado');
          await page.evaluate(p => window.__cangaco.fixarCamera({ scrollX: (p.gx + .5) * 64 - p.w / 2, scrollY: (p.gy + .5) * 64 - p.h / 2 }), { gx: u.gxDesenhado, gy: u.gyDesenhado, w: rect.width, h: rect.height });
          await page.mouse.move(12, 12); await page.waitForTimeout(100);
          const file = await capturar('pescador-oficio-so-' + (novo ? 'pintado-' : 'atual-') + u.frame.split('/').pop() + '-zoom-' + zoom);
          const dest = path.join(dir, path.basename(file)); fs.copyFileSync(file, dest);
          frames.push({ frame: u.frame, zoom, file: dest, unit: (await estado()).unidadesRenderizadas.find(a => a.id === 'pescador') });
        }
      }
      await page.evaluate(() => window.__cangaco.avancar(1)); await page.waitForTimeout(80);
    }
    afirmar(seen.size === 8, 'oito indices distintos de oficio');
    evidence.work.push({ novo, frames });
    const before = (await estado()).tick;
    await page.keyboard.press('p'); await page.waitForTimeout(400); await page.keyboard.press('p');
    afirmar((await estado()).tick > before, 'pesca com sim despausada');
    const tick=(await estado()).tick;await page.waitForTimeout(220);afirmar((await estado()).tick===tick,'pausa estabiliza simulacao');
  }
  await page.goto(base + '/?pausado&semNevoa'); await page.waitForFunction(() => window.__cangaco?.pronto);
  afirmar(!(await estado()).unidadesRenderizadas.some(u => u.sprite?.includes('pescador-pintado')), 'URL normal preservada');
  fs.writeFileSync(path.join(dir, 'pescador-oficio-runtime.json'), JSON.stringify(evidence, null, 2));
}
module.exports = { roteiro };
