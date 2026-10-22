import { expect, test } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { cenarioOraculo, comProdutorOcupado, rochaDaPedreiraDaVila } from './helpers/producao-cenario';
import { gameData } from '../src/sim/data';
import { canPlace } from '../src/sim/placement';
import { step } from '../src/sim/tick';
import { salvar } from '../src/sim/save';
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
