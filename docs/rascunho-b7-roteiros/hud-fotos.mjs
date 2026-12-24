// fotos da interface nova nas duas resolucoes, no build do clone. node hud-fotos.mjs <raiz> <pasta>
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [raiz, pasta] = process.argv.slice(2);
const { abrirJogo } = await import(pathToFileURL(`${raiz}/tools/sertao/navegador.mjs`).href);
const { sossegar } = await import(pathToFileURL(`${raiz}/tools/sertao/foto.mjs`).href);
mkdirSync(pasta, { recursive: true });
for (const [largura, altura] of [[1366, 768], [1920, 1080]]) {
  const jogo = await abrirJogo({ placa: 'rtx', largura, altura, raiz });
  try {
    const foto = (aba, nome) => aba.screenshot({ path: path.join(pasta, `${largura}-${nome}.jpg`), type: 'jpeg', quality: 88 });
    const aperta = async (aba, seletor) => {
      const alvo = aba.locator(seletor).first(); await alvo.scrollIntoViewIfNeeded(); const c = await alvo.boundingBox();
      if (c === null) throw new Error(`sem caixa: ${seletor}`);
      await aba.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await aba.mouse.down(); await aba.waitForTimeout(150); await aba.mouse.up(); await aba.waitForTimeout(350);
    };
    const menu = await jogo.abrir('?menu', { ate: '#menu-inicial [data-acao]' }).catch(async (e) => { console.log('menu:', e.message.slice(0, 200)); return null; });
    if (menu !== null) {
      await menu.waitForTimeout(800); await foto(menu, 'menu');
      for (const [nome, passos] of [['menu-novo', ['novo']], ['menu-campanha', ['campanha']]]) {
        for (const p of passos) await aperta(menu, `#menu-inicial button[data-acao="${p}"]`).catch((e) => console.log(nome, e.message.slice(0, 160)));
        await foto(menu, nome);
      }
      await menu.close();
    }
    const aba = await jogo.abrir('?pausado'); await sossegar(aba);
    await foto(aba, 'jogo');
    for (const g of ['comida', 'materia', 'guerra', 'vila']) { await aperta(aba, `.subaba[data-grupo="${g}"]`); await foto(aba, `aba-${g}`); }
    for (const a of ['distribuicao', 'estatisticas', 'opcoes', 'construir']) { await aperta(aba, `#abas [data-aba="${a}"]`); await foto(aba, `aba-${a}`); }
    // a casa do coronel aberta: com treinos, e o relogio andando
    const casa = await aba.evaluate(() => window.__sertao.palco.telaDaCelula({ gx: 35, gy: 31 }));
    await aba.mouse.move(casa.x, casa.y); await aba.mouse.down(); await aba.waitForTimeout(150); await aba.mouse.up(); await aba.waitForTimeout(400);
    await foto(aba, 'painel-escola');
    await aba.keyboard.press('Escape');
    await aperta(aba, '#jornal-icone').catch((e) => console.log('jornal', e.message.slice(0, 120))); await foto(aba, 'jornal');
    await aba.keyboard.press('Escape'); await aba.keyboard.press('h'); await aba.waitForTimeout(300); await foto(aba, 'ajuda');
    console.log(largura, 'erros:', jogo.erros.slice(0, 5).join(' | ') || 'nenhum');
  } finally { await jogo.fechar(); }
}
