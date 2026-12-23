// K-TERRENO-MUNDO-DE-DEZ-MAPAS (aceite 4) — os dez mapas da campanha, o jogo livre e as salas, no build: a vila nos dois climas, o mapa
// inteiro sem nevoa, e o que se pode contar em vez de olhar: peca sem modelo, erro no console e degrau na emenda dos setores.
//   node tools/sertao/mundo.mjs [--saida docs/propostas/evidencias/mundo] [--placa rtx] [--mapas fase-01-pianco,livre,triangulo]
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { abrirJogo, lerPlaca, RAIZ } from './navegador.mjs';
import { abrirSala, abrirServidor } from './sala.mjs';

const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(nome); return i < 0 ? padrao : args[i + 1]; };
const pasta = path.resolve(RAIZ, opcao('--saida', 'docs/propostas/evidencias/mundo'));
const fases = readdirSync(path.join(RAIZ, 'data/campanha')).filter((f) => /^fase-\d\d-.*\.json$/.test(f)).map((f) => f.replace('.json', '')).sort();
const SALAS = { 'quatro-cantos': ['ia-facil', 'ia-facil', 'ia-facil'], triangulo: ['ia-facil', 'ia-facil'] };
const mapas = opcao('--mapas', [...fases, 'livre', ...Object.keys(SALAS)].join(',')).split(',');
const SETOR = 16;
/** A emenda conta quando a coluna do setor destoa das vizinhas mais do que isto. */
const TETO_DA_EMENDA = 1.35;

const jogo = await abrirJogo({ placa: opcao('--placa', 'rtx') });
const servidor = mapas.some((m) => m in SALAS) ? await abrirServidor() : null;
const falhas = []; const linhas = [];
let placa = null;
try {
  mkdirSync(pasta, { recursive: true });
  for (const mapa of mapas) {
    const errosAntes = jogo.erros.length;
    const aba = mapa in SALAS ? await abrirSala(jogo, servidor, { mapa, vagas: SALAS[mapa] })
      : await jogo.abrir(mapa === 'livre' ? '?pausado' : `?campanha=${mapa}&pausado`);
    placa ??= await lerPlaca(aba);
    await aba.keyboard.press('Escape');
    await aba.evaluate(() => {
      for (const id of ['#ajuda', '#dica']) { const e = document.querySelector(id); if (e !== null) e.style.display = 'none'; }
      if (window.__sertao.laco.pausado) window.__sertao.laco.avancar(3);
    });
    const fotos = [];
    const fotografar = async (nome, vista, clima, clip) => {
      const real = await aba.evaluate(({ v, c }) => {
        const j = window.__sertao; j.palco.mundo.fixarClima(c); j.palco.definirZoom(v.px); if (v.gx !== undefined) j.palco.centrarEm(v);
        return { px: j.palco.vista.pxPorCelula, centro: [j.palco.vista.x, j.palco.vista.z], tick: j.estado().tick, semente: j.estado().rng.seed, lado: j.lado };
      }, { v: vista, c: clima });
      await aba.waitForTimeout(900);
      const arquivo = `${mapa}-${nome}.jpg`;
      const { width, height } = aba.viewportSize();
      const foto = await aba.screenshot({ path: path.join(pasta, arquivo), type: 'jpeg', quality: 86, ...(clip === undefined ? {} : { clip }) });
      writeFileSync(path.join(pasta, `${arquivo}.json`), `${JSON.stringify({ camera: { pxPorCelula: real.px, centro: real.centro }, lado: real.lado, semente: real.semente, tick: real.tick, clima: clima === 1 ? 'chuva' : 'seca', resolucao: [width, height], mapa }, null, 2)}\n`);
      fotos.push({ arquivo, sha256: createHash('sha256').update(foto).digest('hex') });
    };
    // a partida abre em cima da gente do lado, e nao no escuro
    const abertura = await aba.evaluate(() => {
      const j = window.__sertao; const e = j.estado(); const r = j.palco.desenhista.domElement.getBoundingClientRect();
      const meus = [e.predios, e.unidades].flatMap((c) => c.ordem.map((id) => c.porId[id])).filter((x) => x.lado === j.lado);
      const aVista = meus.filter((x) => { const p = j.palco.telaDaCelula(x); return p.x > r.x && p.x < r.right && p.y > r.y && p.y < r.bottom; });
      return { meus: meus.length, aVista: aVista.length };
    });
    if (!(abertura.aVista >= abertura.meus / 2 && abertura.meus > 0)) falhas.push(`${mapa}: abre longe da vila (${abertura.aVista} de ${abertura.meus} a vista)`);
    const casa = await aba.evaluate(() => { const v = window.__sertao.palco.vista; return { gx: v.x - 0.5, gy: v.z - 0.5 }; });
    await fotografar('vila-seca', { px: 44, ...casa }, 0);
    await fotografar('vila-chuva', { px: 44, ...casa }, 1);

    // o mapa inteiro, sem nevoa: so o desenho recebe o estado aberto, a partida nao muda
    const tamanho = await aba.evaluate(() => {
      const { palco } = window.__sertao; const antes = palco.atualizar;
      palco.atualizar = (s) => { const { descoberto: _nevoa, ...aberto } = s; antes(aberto); };
      palco.reiniciar(); palco.atualizar(window.__sertao.estado());
      const u = palco.mundo.ambiente.uMapa.value;
      return { largura: u.x, altura: u.y };
    });
    const PX = 22; const seno = Math.sin((52 * Math.PI) / 180);
    const [w, h] = [Math.ceil(tamanho.largura * PX), Math.ceil(tamanho.altura * PX * seno) + 90];
    const antesDaMoldura = await aba.evaluate(() => { const r = document.querySelector('#jogo canvas').getBoundingClientRect(); return { x: window.innerWidth - r.width, y: window.innerHeight - r.height }; });
    await aba.setViewportSize({ width: w + Math.round(antesDaMoldura.x), height: h + Math.round(antesDaMoldura.y) });
    await aba.waitForTimeout(600);
    const area = await aba.evaluate(() => { const r = document.querySelector('#jogo canvas').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
    await fotografar('inteiro', { px: PX, gx: tamanho.largura / 2 - 0.5, gy: tamanho.altura / 2 - 0.5 }, 0, area);
    const medido = await aba.evaluate(async ({ setor, px }) => {
      const j = window.__sertao; const { palco } = j;
      // a emenda: a diferenca media entre colunas vizinhas de pixels, na divisa do setor e fora dela
      await new Promise((r) => { window.requestAnimationFrame(() => window.requestAnimationFrame(r)); });
      const canvas = palco.desenhista.domElement;
      const copia = document.createElement('canvas'); copia.width = canvas.width; copia.height = canvas.height;
      const lapis = copia.getContext('2d', { willReadFrequently: true });
      const { emenda, chamadas } = await new Promise((r) => {
        window.requestAnimationFrame(() => {
          lapis.drawImage(canvas, 0, 0);
          const { data } = lapis.getImageData(0, 0, copia.width, copia.height);
          const v = palco.vista; const luz = (x, y) => { const i = (y * copia.width + x) * 4; return data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11; };
          const coluna = (x) => { let s = 0; let n = 0; for (let y = 60; y < copia.height - 60; y += 3) { s += Math.abs(luz(x, y) - luz(x - 1, y)); n += 1; } return s / n; };
          const divisas = [];
          for (let gx = setor; gx < palco.mundo.ambiente.uMapa.value.x; gx += setor) {
            const x = Math.round(v.largura / 2 + (gx - v.x) * px);
            if (x < 40 || x > copia.width - 40) continue;
            const nela = Math.max(coluna(x - 1), coluna(x), coluna(x + 1));
            const fora = []; for (let d = 6; d <= 34; d += 1) fora.push(coluna(x - d), coluna(x + d));
            fora.sort((a, b) => a - b);
            divisas.push(Number((nela / fora[Math.floor(fora.length * 0.9)]).toFixed(3)));
          }
          let soma = 0; for (let y = 60; y < copia.height - 60; y += 7) for (let x = 40; x < copia.width - 40; x += 7) soma += luz(x, y);
          r({ emenda: { divisas, pior: Math.max(...divisas), claridade: soma }, chamadas: palco.medidas.chamadas });
        });
      });
      return { emenda, chamadas, triangulos: palco.medidas.triangulos, mapa: j.mapa(), semModelo: [...palco.mundo.predios.semModelo, ...palco.mundo.gente.semModelo], tick: j.estado().tick, setores: palco.mundo.setores ?? null };
    }, { setor: SETOR, px: PX });
    const linha = { mapa, abertura, ...medido, tamanho, erros: jogo.erros.slice(errosAntes), fotos };
    linhas.push(linha);
    if (linha.semModelo.length > 0) falhas.push(`${mapa}: sem modelo ${linha.semModelo.join()}`);
    if (linha.erros.length > 0) falhas.push(`${mapa}: erro no console ${linha.erros[0]}`);
    if (!(linha.emenda.claridade > 0)) falhas.push(`${mapa}: o canvas lido veio preto, a conta da emenda nao vale`);
    if (!(linha.emenda.pior <= TETO_DA_EMENDA)) falhas.push(`${mapa}: emenda na divisa de setor (${linha.emenda.pior})`);
    if (mapa !== 'livre' && medido.mapa.id !== mapa) falhas.push(`${mapa}: abriu ${medido.mapa.id}`);
    console.log(`${mapa}: ${medido.mapa.id} ${tamanho.largura}x${tamanho.altura}, emenda ${linha.emenda.pior}, sem modelo ${linha.semModelo.length}, erros ${linha.erros.length}`);
    await aba.close();
  }
} finally { servidor?.fechar(); await jogo.fechar(); }
const git = (...a) => execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8' }).trim();
writeFileSync(path.join(pasta, 'mapas.json'), `${JSON.stringify({ commit: git('rev-parse', 'HEAD'), arvoreLimpa: git('status', '--short', '--', 'src', 'data', 'public') === '', navegador: jogo.versao, placa, tetoDaEmenda: TETO_DA_EMENDA, abertos: linhas.length, passou: falhas.length === 0, falhas, mapas: linhas }, null, 2)}\n`);
if (falhas.length > 0) { console.log(falhas.join('\n')); process.exitCode = 1; }
