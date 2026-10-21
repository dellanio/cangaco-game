import { baseNativa, limitesPixels } from './fontes-base-depuracao.mjs';

import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

import process from 'node:process';

import { Buffer } from 'node:buffer';

import { log } from 'node:console';

import fs from 'node:fs';

import path from 'node:path';

import { createHash } from 'node:crypto';



const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const state = read('docs/homologacao/2026-10-20-unidades16-estado.json');

const theme = read('data/theme-sertao.json');

const names = { ...theme.civis, ...theme.militares, ...theme.mercenarios };

const manifest = read('assets/depuracao/pintados/manifesto.json');

const images = {};

function embed(buffer,mime='image/png'){const key=createHash('sha256').update(buffer).digest('hex');images[key]??='data:'+mime+';base64,'+buffer.toString('base64');return key;}

function atlas(file) {

  const data = read(file), imageFile = path.join(path.dirname(file), data.meta.image);

  const key = createHash('sha256').update(fs.readFileSync(imageFile)).digest('hex');

  images[key] ??= 'data:image/png;base64,' + fs.readFileSync(imageFile).toString('base64');

  const im=decodePng(fs.readFileSync(imageFile));

  for(const frame of Object.values(data.frames))frame.pixelBox=limitesPixels(im,frame.frame);

  return { image: key, frames: data.frames };

}

const rows = state.unidades.map((u) => {

  const file = u.id === 'laborer' ? 'assets/sprites/units/obreiro-spritecook-pintado/laborer.json'

    : u.id === 'serf' ? 'assets/depuracao/pintados/serf.json' : 'assets/depuracao/pintados/bases/' + u.id + '.json';

  const entry = u.id === 'laborer' ? read('assets/sprites/units/obreiro-spritecook-pintado/manifesto.json').assets[0]

    : manifest.assets.find((e) => e.id === u.id);

  const data = atlas(file), actions = [...new Set(Object.keys(data.frames).map((k) => k.split('/')[1]))];

  const work = actions.filter((a) => !['andar', 'parado', 'morrer', 'atacar'].includes(a));

  const row = { id: u.id, name: names[u.id]?.curto ?? names[u.id]?.nome ?? u.id,

    data, anchor: entry?.anchor ?? [.5, 1], animations: entry?.animacoes ?? {}, work,

    baseLabel: u.id === 'laborer' ? 'Pintada · repouso' : 'Pintada · base estática',

    walkLabel: u.id === 'laborer' ? 'Pintada existente · 8 quadros' : 'Animação antiga preservada',

    workLabel: u.id === 'laborer' ? 'Pintada existente' : 'Animação antiga preservada' };

  row.largeBase=baseNativa(u.id,data.frames,embed);return row;

});

const pilot = { ...atlas('assets/sprites/previas/lenhador-piloto/woodcutter.json'),

  entry: read('assets/sprites/previas/lenhador-piloto/entrada.json') };

const demoFile = 'test-output/lenhador-piloto-corte.save.txt';

const demo = fs.existsSync(demoFile) ? { save: fs.readFileSync(demoFile,'utf8'), pos: read('test-output/lenhador-piloto-corte.json') } : null;

const payload = { rows, images, pilot, demo };

function viewer(data, browser) {

  const { document, Image, Option, requestAnimationFrame } = browser;

  const $ = (q) => document.querySelector(q);

  const rows = data.rows, pictures = {}, tracks = [];

  let playing = true, clock = 0, last = 0;

  const mirror = { o: 'l', no: 'ne', so: 'se' };

  function resolve(row, action) {

    const dir = $('#direction').value;

    let frames = row.data.frames, image = row.data.image, scale = 1, anchor = row.anchor, kind = action === 'parado' ? row.baseLabel : action === 'andar' ? row.walkLabel : row.workLabel;

    const candidate = row.id === 'woodcutter' && dir === 's' && $('#pilot').checked && ['parado', 'andar', 'trabalhar'].includes(action);

    if (candidate) { frames = data.pilot.frames; image = data.pilot.image; scale = .5; anchor = data.pilot.entry.anchor; kind = 'Pintada candidata · frontal · sem homologação'; }

    if(!candidate && action==='parado' && row.largeBase.frames[row.id+'/parado/'+(mirror[dir]??dir)+'/0000']){frames=row.largeBase.frames;image=row.largeBase.image;kind='Pintada · master nativo';}

    const anim = candidate ? data.pilot.entry.animacoes[action] : row.animations[action];

    let selected = dir, flip = false;

    let keys = Object.keys(frames).filter((k) => k.startsWith(row.id + '/' + action + '/' + selected + '/')).sort();

    if (!keys.length && mirror[dir]) { selected = mirror[dir]; flip = true; keys = Object.keys(frames).filter((k) => k.startsWith(row.id + '/' + action + '/' + selected + '/')).sort(); }

    const native=frames[keys[0]];if(native?.displayScale){scale=native.displayScale;anchor=native.anchor;kind+=' · '+native.sourceNote;}

    return { frames, image, scale, anchor, kind, keys, flip, fps: action === 'andar' ? keys.length / .8 : anim?.fps ?? 10 };

  }

  function stage(row, action, cell) {

    const status = document.createElement('p'); status.className = 'status'; cell.append(status);

    const canvas = document.createElement('canvas'); canvas.width = 600; canvas.height = 680; cell.append(canvas);

    const counter = document.createElement('small'); cell.append(counter);

    const pixels=document.createElement('p');pixels.className='pixels';pixels.title='Indicador calculado apenas pela escala: não mede desfoque, qualidade artística ou aprovação.';cell.append(pixels);

    tracks.push({ row, action, canvas, status, counter, pixels });

  }

  for (const row of rows) {

    const el = document.createElement('section'); el.className = 'unit'; el.id = 'unit-' + row.id; el.dataset.id = row.id;

    const title = document.createElement('h2'); title.textContent = row.name;

    const id = document.createElement('small'); id.textContent = row.id; title.append(id); el.append(title);

    const grid = document.createElement('div'); grid.className = 'grid'; el.append(grid);

    for (const [label, action] of [['Base / repouso', 'parado'], ['Caminhada', 'andar'], ['Trabalho de ofício', row.work[0]]]) {

      const cell = document.createElement('article'), h = document.createElement('h3'); h.textContent = label; cell.append(h); grid.append(cell);

      if (!action) { const msg = document.createElement('p'); msg.className = 'missing'; msg.textContent = 'Sem trabalho de ofício neste atlas.'; cell.append(msg); continue; }

      stage(row, action, cell);

      if (label === 'Trabalho de ofício' && row.work.length > 1) {

        const track = tracks[tracks.length - 1], select = document.createElement('select'); select.setAttribute('aria-label', 'Ofício de ' + row.name);

        for (const a of row.work) select.add(new Option(a, a)); select.onchange = () => { track.action = select.value; clock = 0; render(); }; cell.insertBefore(select, cell.children[1]);

      }

    }

    if (row.id === 'woodcutter') { const note = document.createElement('p'); note.className = 'note'; note.textContent = 'Pilotos S: 16 desenhos de caminhar e 16 de cortar. A caminhada tem falhas de passagem; o corte usa margem maior para preservar o machado. Outras direções mostram a animação antiga. Não é aprovação de produção.'; el.append(note); }

    $('#units').append(el);

  }

  function render() {

    const zoom = Number($('#zoom').value), state = [];

    for (const t of tracks) {

      const clip = resolve(t.row, t.action), ctx = t.canvas.getContext('2d'), q = clip.keys.length ? Math.floor(clock * clip.fps) % clip.keys.length : 0, key = clip.keys[q], frame = clip.frames[key];

      const bounds=t.canvas.getBoundingClientRect(),visible=bounds.bottom>=0&&bounds.top<=browser.innerHeight;

      const signature=[key,clip.image,clip.flip,zoom,bounds.width,visible,Boolean(pictures[clip.image])].join('|');

      if(t.signature===signature){state.push(t.snapshot);continue;}

      t.signature=signature;

      t.status.textContent = clip.kind + (clip.keys.length ? ' · ' + clip.keys.length + ' quadro(s)' : ' · direção ausente');

      t.counter.textContent = clip.keys.length ? 'Quadro ' + (q + 1) + ' / ' + clip.keys.length + ' · ' + t.action : 'Sem quadros';

      t.canvas.dataset.frame = key ?? ''; t.canvas.dataset.source = clip.kind;

      ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, 300, 340);

      ctx.fillStyle = '#282e2b'; ctx.fillRect(0, 0, 300, 340);

      ctx.strokeStyle = '#63776a'; ctx.beginPath(); ctx.moveTo(20, 285); ctx.lineTo(280, 285); ctx.stroke();

      if (visible && frame && pictures[clip.image]) {

        const f = frame.frame, source = frame.sourceSize ?? { w: f.w, h: f.h }, trim = frame.spriteSourceSize, k = zoom * clip.scale;

        ctx.save(); ctx.translate(150, 285); if (clip.flip) ctx.scale(-1, 1);

        ctx.imageSmoothingEnabled = true;

        ctx.drawImage(pictures[clip.image], f.x, f.y, f.w, f.h,

          (-clip.anchor[0] * source.w + (trim?.x ?? 0)) * k, (-clip.anchor[1] * source.h + (trim?.y ?? 0)) * k,

          (trim?.w ?? f.w) * k, (trim?.h ?? f.h) * k); ctx.restore();

      }

      let metrics=null;

      if(frame){const f=frame.frame,box=frame.pixelBox,ratio=zoom*clip.scale*(bounds.width/300),density=1/ratio,percent=Math.round(Math.min(1,density)*100);

        metrics={texture:[f.w,f.h],figure:[box.w,box.h],display:[Math.round(box.w*ratio),Math.round(box.h*ratio)],percent,pixelsPerCSS:density};

        t.pixels.textContent='Quadro: '+f.w+'×'+f.h+' px · Figura: '+box.w+'×'+box.h+' px\nExibida: '+metrics.display.join('×')+' px CSS\nNitidez por escala: '+percent+'% · '+(ratio>1?'ampliado '+ratio.toFixed(2)+'×':'sem ampliação')+' · '+density.toFixed(2)+' px fonte/px tela';

        t.pixels.dataset.percent=String(percent);t.pixels.dataset.texture=f.w+'x'+f.h;

      }else t.pixels.textContent='Sem quadro para medir';

      t.snapshot={ id: t.row.id, action: t.action, frame: key, frames: clip.keys.length, source: clip.kind, metrics };state.push(t.snapshot);

    }

    browser.__unidades = { ready: Object.keys(pictures).length === Object.keys(data.images).length, rows: rows.length, playing, clock, tracks: state };

  }

  $('#pause').onclick = () => { playing = !playing; $('#pause').textContent = playing ? 'Pausar' : 'Reproduzir'; render(); };

  $('#step').onclick = () => { playing = false; $('#pause').textContent = 'Reproduzir'; clock += .05; render(); };

  for (const id of ['direction', 'zoom', 'speed', 'pilot']) $('#' + id).onchange = () => { clock = 0; render(); };

  $('#search').oninput = () => { const q = $('#search').value.toLocaleLowerCase(); for (const el of document.querySelectorAll('.unit')) el.hidden = !el.textContent.toLocaleLowerCase().includes(q); };

  $('#game').onclick = (event) => {

    if (!data.demo || browser.location.protocol === 'file:') return;

    event.preventDefault();

    const storage = browser.localStorage, key = 'cangaco:partida';

    const saved = storage.getItem(key);

    if (!saved) storage.setItem(key,data.demo.save);

    const game = browser.open($('#game').href,'lenhador-piloto');

    if (!saved && game) {

      const timer = browser.setInterval(() => {

        if (game.closed) { browser.clearInterval(timer); return; }

        if (game.__cangaco?.pronto) {

          game.__cangaco.fixarCamera({ scrollX:data.demo.pos.gx*64-550,scrollY:data.demo.pos.gy*64-350 });

          browser.clearInterval(timer);

        }

      },200);

    }

    if (saved) $('#loading').textContent = 'Partida existente preservada. Prévia do Lenhador disponível nas colunas abaixo.';

  };

  Promise.all(Object.entries(data.images).map(([key, url]) => new Promise((ok, fail) => { const img = new Image(); img.onload = () => { pictures[key] = img; ok(); }; img.onerror = fail; img.src = url; }))).then(() => { render(); $('#loading').textContent = '29 unidades carregadas'; }).catch(() => { $('#loading').textContent = 'Erro ao carregar imagens'; });

  function loop(now) { if (last && playing) clock += Math.min(.1, (now - last) / 1000) * Number($('#speed').value); last = now; if (Object.keys(pictures).length) render(); requestAnimationFrame(loop); }

  requestAnimationFrame(loop);

}

const html = '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Piancó — Depuração das 29 unidades</title><style>'

  + 'body{margin:0;background:#141b19;color:#e8e5da;font:15px system-ui}header{position:sticky;top:0;z-index:2;background:#1d2925;padding:16px 24px;border-bottom:1px solid #66765b}h1{font-size:23px;margin:0 0 8px}header p{margin:7px 0;color:#c7cbbb}.controls{display:flex;gap:12px;align-items:center;flex-wrap:wrap}button,select,input{padding:7px 10px;background:#34443b;border:1px solid #718270;color:white;border-radius:5px}a{color:#ded49f}.unit{padding:18px 24px;border-bottom:1px solid #586358}.unit[hidden]{display:none}h2{margin:0 0 8px;font-size:20px}h2 small{margin-left:15px;color:#aab9ad;font-size:13px}.grid{display:grid;grid-template-columns:repeat(3,minmax(220px,1fr));gap:12px}article{background:#202a25;padding:12px;border-radius:8px}h3{font-size:15px;margin:0 0 6px}.status{height:64px;overflow:auto;font-size:12px;color:#dbc99a}canvas{width:300px;height:340px;max-width:100%;display:block;margin:auto}small{color:#b1bcb2}.note{color:#e2c580;max-width:1000px}.missing{color:#b6c0b7;padding:60px 0}.pixels{white-space:pre-line;font:12px/1.6 system-ui;color:#bdd4c7;border-top:1px solid #45594c;padding-top:8px}.pixels[data-percent="50"]{color:#efc57d}footer{padding:24px}@media(max-width:780px){.grid{grid-template-columns:1fr}header{position:static}}'

  + '</style><header><h1>Piancó · Depuração das 29 unidades</h1><p>Uma unidade por linha · bases de masters nativos · esta página não executa a simulação.</p><div class="controls">'

  + '<input id="search" aria-label="Buscar unidade" placeholder="Buscar unidade"><label>Direção <select id="direction"><option value="s">Frente · S</option><option value="se">SE</option><option value="l">Leste</option><option value="ne">NE</option><option value="n">Costas · N</option><option value="no">NO</option><option value="o">Oeste</option><option value="so">SO</option></select></label><label>Zoom <select id="zoom"><option>.5</option><option>1</option><option selected>2</option></select></label>'

  + '<label>Velocidade <select id="speed"><option>.25</option><option>.5</option><option selected>1</option><option>2</option></select></label><button id="pause">Pausar</button><button id="step">Avançar 50 ms</button><label><input type="checkbox" id="pilot" checked> Pilotos frontais do Lenhador</label></div><p id="loading">Carregando…</p><a id="game" href="/?livre&semNevoa&arte=pintada&depuracao=woodcutter&lenhadorPiloto=1" target="_blank">Abrir prévia do Lenhador no jogo</a></header><main id="units"></main>'

  + '<footer>Nitidez por escala mede a densidade de pixels fonte por pixel de exibição CSS: 100% significa ausência de ampliação; 50% significa ampliação 2×. Não é medida de desfoque nem nota artística. As animações antigas permanecem identificadas. Masters históricos e candidatas têm indicação na coluna da base; nenhuma reprovação foi removida.</footer><script id="sprite-data" type="application/json">' + JSON.stringify(payload).replaceAll('<', '\\u003c') + '</script><script>(' + viewer.toString() + ')(JSON.parse(document.getElementById("sprite-data").textContent),globalThis);</script></html>';

const output = process.argv[2] ?? 'D:/projetos-pessoal/cangaco-game-candidatos/exportacoes/depuracao-unidades.html';

fs.mkdirSync(path.dirname(output), { recursive: true }); fs.writeFileSync(output, html);

log(JSON.stringify({ output, rows: rows.length, images: Object.keys(images).length, bytes: Buffer.byteLength(html) }));

