import { criarPonte } from '../src/render/ponte';
import { direcaoDoPasso } from '../src/render/manifesto';
import { expect, test } from 'vitest';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { cenarioOraculo, comProdutorOcupado, rochaDaPedreiraDaVila } from './helpers/producao-cenario';
import { gameData } from '../src/sim/data';
import { canPlace } from '../src/sim/placement';
import { step } from '../src/sim/tick';
import { salvar, carregar } from '../src/sim/save';
import { direcaoDoTrabalho } from '../src/render/acao-de-unidade';
const dir = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output';
test('prepara Pedreiro com trabalho real leste, sem alterar FSM/direção', () => {
  mkdirSync(dir,{recursive:true});
  let s=cenarioOraculo();
  const [tx,ty]=rochaDaPedreiraDaVila();
  const target=tx+','+ty;
  expect(s.recursos[target]?.tipo).toBe('rock');
  s={...s, recursos:Object.fromEntries(Object.entries(s.recursos).filter(([k,r])=>r.tipo!=='rock'||k===target))};
  let casa:{gx:number;gy:number}|null=null;
  for(let dy=-2;dy<=1&&!casa;dy++)for(let dx=-7;dx<=-3&&!casa;dx++) {
    if(canPlace(s,'quarry',tx+dx,ty+dy).ok)casa={gx:tx+dx,gy:ty+dy};
  }
  expect(casa).not.toBeNull();
  s=comProdutorOcupado(s,{tipo:'quarry',id:'pedreira-previa',unidade:'pedreiro-previa',...casa!},gameData);
  s=step(s,[{type:'SetBuildingPaused',predio:'q1',pausado:true}]);
  let oficio=false,andar=false,oeste=false;
  const observed=new Set<string>();
  for(let i=0;i<2000&&(!oficio||!andar||!oeste);i++) {
    s=step(s,[]);const u=s.unidades.porId['pedreiro-previa']!;
    observed.add(u.fsm+':'+direcaoDoTrabalho(s,u));
    const next=u.fsmData.caminho?.[0];
    const action=!oficio&&u.fsm==='colhendo'&&direcaoDoTrabalho(s,u)==='l'?'oficio'
      :!andar&&next&&next.gx>u.gx&&next.gy===u.gy?'andar'
      :!oeste&&next&&next.gx<u.gx&&next.gy===u.gy?'andar-oeste':null;
    if(action) {
      writeFileSync(dir+'/ciclos-oito-pedreiro-'+action+'.save.txt',salvar(s));
      writeFileSync(dir+'/ciclos-oito-pedreiro-'+action+'.json',JSON.stringify({id:u.id,gx:u.gx,gy:u.gy,tick:s.tick}));
      if(action==='oficio')oficio=true;else if(action==='andar-oeste')oeste=true;else andar=true;
    }
  }
  writeFileSync(dir+'/ciclos-oito-pedreiro-diagnostico.json',JSON.stringify({target,casa,observed:[...observed],unidade:s.unidades.porId['pedreiro-previa']},null,2));
  expect({oficio,andar,oeste}).toEqual({oficio:true,andar:true,oeste:true});
},20000);
test('prepara Lenhador por passos reais, com corte sul e caminhada', async () => {
  const { tilesDeW1 } = await import('./helpers/mata-curta');
  const { especieNoTile } = await import('../src/sim/caatinga');
  mkdirSync(dir,{recursive:true}); let s=cenarioOraculo();
  const alvo=tilesDeW1(s,gameData).find(k=>{const [gx,gy]=k.split(',').map(Number);return especieNoTile(gx!,gy!,s.recursos[k]!)==='presente';});
  expect(alvo).toBeDefined();const [tx,ty]=alvo!.split(',').map(Number);
  s={...s,recursos:Object.fromEntries(Object.entries(s.recursos).filter(([k,r])=>r.tipo!=='tree'||k===alvo))};
  let casa:{gx:number;gy:number}|null=null;
  for(let dy=0;dy<3&&!casa;dy++)for(let dx=0;dx<5&&!casa;dx++) {
    const gx=tx!+dx,gy=ty!-6+dy;if(canPlace(s,'woodcutters',gx,gy).ok)casa={gx,gy};
  }
  expect(casa).not.toBeNull();
  s=comProdutorOcupado(s,{tipo:'woodcutters',id:'casa-previa',unidade:'lenhador-previa',...casa!},gameData);
  s=step(s,[{type:'SetBuildingPaused',predio:'w1',pausado:true},{type:'SetBuildingPaused',predio:'w2',pausado:true}]);
  let oficio=false,andar=false;
  for(let i=0;i<4000&&(!oficio||!andar);i++) {
    s=step(s,[]);const u=s.unidades.porId['lenhador-previa']!;const next=u.fsmData.caminho?.[0];
    const action=!oficio&&u.fsm==='colhendo'&&direcaoDoTrabalho(s,u)==='s'?'oficio'
      :!andar&&next&&next.gx===u.gx&&next.gy>u.gy?'andar':null;
    if(action) {
      writeFileSync(dir+'/ciclos-oito-lenhador-'+action+'.save.txt',salvar(s));
      writeFileSync(dir+'/ciclos-oito-lenhador-'+action+'.json',JSON.stringify({id:u.id,gx:u.gx,gy:u.gy,tick:s.tick}));
      if(action==='oficio')oficio=true;else andar=true;
    }
  }
  expect({oficio,andar}).toEqual({oficio:true,andar:true});
},20000);

test('prepara oficio sul do Pedreiro por passos reais ao norte da rocha', () => {
  mkdirSync(dir, { recursive: true });
  const inicial = cenarioOraculo();
  const [tx, ty] = rochaDaPedreiraDaVila();
  const target = tx + ',' + ty;
  const base = { ...inicial, recursos: Object.fromEntries(Object.entries(inicial.recursos).filter(([k, r]) => r.tipo !== 'rock' || k === target)) };
  let capturado = false;
  for (let dy = -4; dy >= -7 && !capturado; dy--) for (let dx = -2; dx <= 1 && !capturado; dx++) {
    const casa = { gx: tx + dx, gy: ty + dy };
    if (!canPlace(base, 'quarry', casa.gx, casa.gy).ok) continue;
    let s = comProdutorOcupado(base, { tipo: 'quarry', id: 'pedreira-previa', unidade: 'pedreiro-previa', ...casa }, gameData);
    s = step(s, [{ type: 'SetBuildingPaused', predio: 'q1', pausado: true }]);
    for (let i = 0; i < 1200; i++) {
      s = step(s, []);
      const u = s.unidades.porId['pedreiro-previa']!;
      if (u.fsm === 'colhendo' && direcaoDoTrabalho(s, u) === 's') {
        writeFileSync(dir + '/ciclos-oito-pedreiro-oficio-s.save.txt', salvar(s));
        writeFileSync(dir + '/ciclos-oito-pedreiro-oficio-s.json', JSON.stringify({ id: u.id, gx: u.gx, gy: u.gy, tick: s.tick, target, casa }));
        capturado = true;
        break;
      }
    }
  }
  expect(capturado).toBe(true);
}, 20000);

test('prepara vistas traseiras e diagonal do Pedreiro com tarefas e percursos reais', () => {
  mkdirSync(dir, { recursive: true });
  const inicial = cenarioOraculo();
  const [ax, ay] = rochaDaPedreiraDaVila();
  const rocks = Object.entries(inicial.recursos).filter(([, r]) => r.tipo === 'rock')
    .map(([key]) => { const [gx, gy] = key.split(',').map(Number); return { key, gx: gx!, gy: gy! }; })
    .sort((a, b) => (Math.abs(a.gx - ax) + Math.abs(a.gy - ay)) - (Math.abs(b.gx - ax) + Math.abs(b.gy - ay)) || a.gy - b.gy || a.gx - b.gx).slice(0, 8);
  const encontrados = new Set<string>();
  const tentativas: object[] = [];
  for (const rock of rocks) {
    const base = { ...inicial, recursos: Object.fromEntries(Object.entries(inicial.recursos).filter(([k, r]) => r.tipo !== 'rock' || k === rock.key)) };
    for (let dy = -6; dy <= 4 && encontrados.size < 5; dy++) for (let dx = -6; dx <= 4 && encontrados.size < 5; dx++) {
      const casa = { gx: rock.gx + dx, gy: rock.gy + dy };
      if (!canPlace(base, 'quarry', casa.gx, casa.gy).ok) continue;
      let s = comProdutorOcupado(base, { tipo: 'quarry', id: 'pedreira-previa', unidade: 'pedreiro-previa', ...casa }, gameData);
      s = step(s, [{ type: 'SetBuildingPaused', predio: 'q1', pausado: true }]);
      const observed = new Set<string>();
      for (let i = 0; i < 600; i++) {
        s = step(s, []);
        const u = s.unidades.porId['pedreiro-previa']!;
        const d = direcaoDoTrabalho(s, u);
        const next = u.fsmData.caminho?.[0];
        if (u.fsm === 'colhendo' && d) observed.add(d);
        const norte = u.fsmData.caminho?.slice(0, 3);
        const trechoNorte = norte?.length === 3 && norte.every((p, j) => p.gx === u.gx && p.gy === u.gy - j - 1);
        const name = u.fsm === 'colhendo' && ['n', 'ne', 'se', 'so'].includes(d ?? '') ? 'oficio-' + d
          : next && trechoNorte ? 'andar-n' : null;
        if (name && !encontrados.has(name)) {
          encontrados.add(name);
          writeFileSync(dir + '/ciclos-oito-pedreiro-' + name + '.save.txt', salvar(s));
          writeFileSync(dir + '/ciclos-oito-pedreiro-' + name + '.json', JSON.stringify({ id: u.id, gx: u.gx, gy: u.gy, tick: s.tick, target: rock.key, casa }));
        }
        if (encontrados.size === 5 || (u.fsm === 'colhendo' && encontrados.has('andar-n'))) break;
      }
      tentativas.push({ target: rock.key, casa, observed: [...observed] });
    }
    if (encontrados.size === 5) break;
  }
  writeFileSync(dir + '/pedreiro-vistas-diagnostico.json', JSON.stringify({ encontrados: [...encontrados], tentativas }, null, 2));
  expect([...encontrados].sort()).toEqual(['andar-n', 'oficio-n', 'oficio-ne', 'oficio-se', 'oficio-so']);
}, 90000);


test('prepara morte do Pedreiro durante movimento ou oficio reais, sem forcar direcao de civil', () => {
  mkdirSync(dir, { recursive: true });
  for (const [vista, origem] of [['s', 'oficio-s'], ['l', 'oficio'], ['se', 'oficio-se'], ['o', 'andar-oeste'], ['so', 'oficio-so'], ['n', 'oficio-n']] as const) {
    let antes = carregar(readFileSync(dir + '/ciclos-oito-pedreiro-' + origem + '.save.txt', 'utf8'));
    let achou = false;
    for (let i = 0; i < 3000 && !achou; i++) {
      const u = antes.unidades.porId['pedreiro-previa'];
      if (!u) break;
      const proximo = u.fsmData.caminho?.[0];
      const trabalho = u.fsm === 'colhendo' ? direcaoDoTrabalho(antes, u) : null;
      const direcao = trabalho ?? (proximo ? direcaoDoPasso(proximo.gx - u.gx, proximo.gy - u.gy, 8) : null);
      if (direcao === vista) {
        // Apenas a condicao inicial da fixture muda; caminho/FSM/alvo/direcao vieram do step real.
        antes = { ...antes, unidades: { ...antes.unidades, porId: { ...antes.unidades.porId, [u.id]: { ...u, condicao: 1 } } } };
        const ponte = criarPonte(); ponte.atual = antes; ponte.atual = step(antes, []);
        expect(ponte.atual.events.some(e => e.type === 'unit-starved' && e.unidade === u.id)).toBe(true);
        const morte = ponte.consumirMortes!().find(m => m.id === u.id);
        expect(morte?.direcao).toBe(vista);
        expect(ponte.atual.unidades.porId[u.id]).toBeUndefined();
        writeFileSync(dir + '/ciclos-oito-pedreiro-morte-' + vista + '.save.txt', salvar(antes));
        writeFileSync(dir + '/ciclos-oito-pedreiro-morte-' + vista + '.json', JSON.stringify({ id: u.id, gx: u.gx, gy: u.gy, tick: antes.tick, direcao: vista }));
        achou = true;
      } else antes = step(antes, []);
    }
    expect(achou, 'direcao real ausente: ' + vista).toBe(true);
  }
}, 30000);
