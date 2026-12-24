// K-TELA-AUDIO-DA-PARTIDA — o som no navegador de verdade: cada aviso, pelo que a partida faz; e mudo, pausa, retomada, recomeco e troca de partida
// sem canal dobrado. Conta eventos e vozes. Ninguem escutou: a escuta por pessoa e do operador, e o registro diz isso.
//   node tools/sertao/som-da-partida.mjs [--saida docs/propostas/evidencias/audio] [--placa rtx] [--pontos 0.25, sem placa de video]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { montarCenas } from './cenas-da-medida.mjs';
import { FASE } from './cenarios-sim.mjs';
import { caderno, doCommit, opcoes } from './foto.mjs';
import { abrirJogo, comMenosPontos, lerPlaca, RAIZ } from './navegador.mjs';

const { opcao } = opcoes();
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/audio'));
const { falhas, afirmar } = caderno();
const cenas = await montarCenas(RAIZ, ['combate-300'], 200);
const pontos = Number(opcao('--pontos', process.env.CANGACO_PONTOS ?? '1'));
const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const registro = {}; let placa;
const sons = (aba) => aba.evaluate(() => ({ ...window.__cangacoSom.contadores(), trilha: window.__cangacoSom.trilha(), audio: window.__audio }));
/** Conta o que o navegador criou: um contexto e um elemento por laco, por mais que a partida troque. */
const vigiar = (contexto) => contexto.addInitScript(() => {
  const m = { contextos: 0, fontes: 0, elementos: 0 }; window.__audio = m;
  const { AudioContext: C, Audio: A } = window;
  window.AudioContext = class extends C { constructor(...a) { super(...a); m.contextos += 1; } createBufferSource() { m.fontes += 1; return super.createBufferSource(); } };
  window.Audio = function Audio(...a) { m.elementos += 1; return new A(...a); };
});
const abrir = async (busca) => {
  const contexto = await jogo.navegador.newContext({ viewport: { width: 1920, height: 1080 } }); if (pontos < 1) await comMenosPontos(contexto, pontos); await vigiar(contexto);
  const aba = await jogo.abrir(busca, { contexto });
  await aba.keyboard.press('Escape');
  await aba.mouse.click(900, 40); // o gesto que o navegador pede para soltar o som
  return aba;
};
const tocando = (c) => Object.entries(c.trilha).filter(([, v]) => v.tocando).map(([k]) => k);
try {
  // entrega, obra pronta e recusa: a vila do recorte anda sozinha, e a planta em cima da rua e recusada
  const vila = await abrir('?recorte');
  placa = await lerPlaca(vila);
  await vila.evaluate(() => { const { palco, laco } = window.__sertao; palco.centrarEm({ gx: 37, gy: 34 }); while (laco.velocidade < 3) laco.acelerar(); laco.retomar(); });
  await vila.waitForTimeout(3000); // os arquivos chegam e sao decodificados na primeira vez
  await vila.waitForFunction(() => { const { porId } = window.__cangacoSom.contadores(); return (porId['goods-produced'] ?? 0) > 0 && (porId['building-completed'] ?? 0) > 0; }, null, { timeout: 90_000 });
  await vila.evaluate(() => { window.__sertao.enviar({ type: 'PlaceBlueprint', buildingId: 'bakery', gx: 25, gy: 34 }); });
  await vila.waitForFunction(() => (window.__cangacoSom.contadores().porId['command-rejected'] ?? 0) > 0, null, { timeout: 10_000 });
  registro.vila = await sons(vila);
  afirmar(registro.vila.tocados > 0 && registro.vila.audio.contextos === 1, `vila: ${registro.vila.tocados} sons tocados, ${registro.vila.audio.contextos} contexto`);

  // pausa e retomada nao dobram laco nenhum
  const antes = await sons(vila);
  for (let i = 0; i < 5; i += 1) { await vila.keyboard.press('p'); await vila.waitForTimeout(300); }
  await vila.keyboard.press('p'); await vila.waitForTimeout(500);
  const depois = await sons(vila);
  afirmar(depois.audio.elementos <= antes.audio.elementos + 1 && depois.audio.contextos === 1, `pausa seis vezes: elementos ${antes.audio.elementos} -> ${depois.audio.elementos}, contextos ${depois.audio.contextos}`);
  afirmar(tocando(depois).length <= 2, `trilha: ${tocando(depois).join(', ')}`);

  // mudo: nada mais toca, e os contadores dizem silencio; de volta, toca de novo
  const mudo = async (quer) => { await vila.click('#abas [data-aba="opcoes"]', { delay: 150 }); await vila.click('#opcoes [data-acao="opcoes-de-som"]', { delay: 150 }); await vila.setChecked('[data-volume="mudo"]', quer); await vila.keyboard.press('Escape'); await vila.keyboard.press('Escape'); };
  await mudo(true); const calado0 = await sons(vila); await vila.waitForTimeout(6000); const calado = await sons(vila);
  afirmar(calado.audio.fontes === calado0.audio.fontes, `mudo: ${calado.audio.fontes - calado0.audio.fontes} fontes novas em 6 s`);
  afirmar(tocando(calado).every((k) => calado.trilha[k].volume === 0), 'mudo: a trilha esta a zero');
  await mudo(false); await vila.waitForTimeout(8000); const devolta = await sons(vila);
  afirmar(devolta.audio.fontes > calado.audio.fontes, `sem mudo: ${devolta.audio.fontes - calado.audio.fontes} fontes novas`);
  registro.mudo = { calado: calado.audio, devolta: devolta.audio };
  await vila.close();

  // a batalha cheia, o recomeco tres vezes e a derrota por cima dela
  const luta = await abrir(`?campanha=${FASE}&pausado`);
  const comecar = () => luta.evaluate((s) => { const { laco, substituir, palco } = window.__sertao; laco.pausar(); substituir(s); palco.definirZoom(44); palco.centrarEm({ gx: 75, gy: 77 }); laco.retomar(); }, cenas['combate-300'].estado);
  const rodadas = [];
  for (let i = 0; i < 3; i += 1) { await comecar(); await luta.waitForTimeout(12_000); rodadas.push(await sons(luta)); }
  const [r1, , r3] = rodadas;
  afirmar(r1.vozes.pico > 4 && r3.vozes.pico <= 14 + 7, `batalha: pico de ${r3.vozes.pico} vozes, ${r3.vozes.cortadas} cortadas`);
  afirmar(r3.audio.contextos === 1 && r3.audio.elementos <= r1.audio.elementos + 1, `recomeco: elementos ${r1.audio.elementos} -> ${r3.audio.elementos}, contextos ${r3.audio.contextos}`);
  // o prazo da fase vence com a luta cheia: quem decide a derrota e a regra, e o aviso tem de soar por cima do combate
  const prazo = JSON.parse(readFileSync(path.join(RAIZ, `data/campanha/${FASE}.json`), 'utf8')).objetivos.derrota.find((o) => o.tipo === 'prazo').segundos * 10;
  await luta.evaluate((ticks) => { const j = window.__sertao; const s = j.estado(); j.laco.pausar(); j.substituir({ ...s, fase: { ...s.fase, inicio: s.tick - ticks + 20 } }); j.laco.retomar(); }, prazo);
  await luta.waitForFunction(() => (window.__cangacoSom.contadores().porId.defeat ?? 0) > 0, null, { timeout: 20_000 });
  await luta.waitForTimeout(1500);
  registro.batalha = { rodadas, derrota: await sons(luta) };
  afirmar(registro.batalha.derrota.porId.defeat === 1, `derrota: tocou ${registro.batalha.derrota.porId.defeat} vez`);
  afirmar(await luta.locator('#fim-de-partida').isVisible() || await luta.locator('#falas').isVisible(), 'a derrota tambem aparece na tela');
  await luta.waitForTimeout(4000);
  const quieto = await sons(luta);
  afirmar(quieto.vozes.vivas <= 1, `depois do fim, ${quieto.vozes.vivas} vozes`);
  await luta.close();
  afirmar(jogo.erros.length === 0, `${jogo.erros.length} erros no console ${jogo.erros[0] ?? ''}`);
} finally { await jogo.fechar(); }
mkdirSync(pasta, { recursive: true });
writeFileSync(path.join(pasta, 'audio.json'), `${JSON.stringify({ ...doCommit(), navegador: jogo.versao, pontosPorPonto: pontos, placa, escutaPorPessoa: 'pendente do operador', registro, falhas }, null, 2)}\n`);
if (falhas.length > 0) process.exitCode = 1;
