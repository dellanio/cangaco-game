import { afterEach, expect, test } from 'vitest';
import { registrarPilotoDoLenhador, spriteDoLenhadorPiloto } from '../src/render/lenhador-piloto';
import entrada from '../assets/sprites/previas/lenhador-piloto/entrada.json';
import dados from '../assets/sprites/previas/lenhador-piloto/woodcutter.json';
import type { EntradaDeCamada } from '../src/render/manifesto';
const piloto = { entrada: entrada as unknown as EntradaDeCamada, atlas: { chave: 'piloto', url: '/piloto.png', dados } };
const tem = (_chave: string, nome: string) => Object.hasOwn(dados.frames, nome);
afterEach(() => registrarPilotoDoLenhador(null));
test('normal e estados/direções ausentes continuam sem substituição', () => {
  expect(spriteDoLenhadorPiloto('woodcutter','andar','s',0,0,tem)).toBeNull();
  registrarPilotoDoLenhador(piloto);
  for (const [id,acao,dir] of [['serf','andar','s'],['woodcutter','andar','n'],['woodcutter','plantar','s']]) {
    expect(spriteDoLenhadorPiloto(id!,acao!,dir!,0,0,tem)).toBeNull();
  }
});
test('andar por distância percorre16 imagens distintas e fecha sem mudar velocidade', () => {
  registrarPilotoDoLenhador(piloto);
  const vistos = new Set(Array.from({length:16},(_,i) => spriteDoLenhadorPiloto('woodcutter','andar','s',i/16,0,tem)?.frame));
  expect(vistos.size).toBe(16); expect(vistos.has(undefined)).toBe(false);
  expect(spriteDoLenhadorPiloto('woodcutter','andar','s',1,0,tem)?.frame).toBe('woodcutter/andar/s/0000');
});
test('corte usa16 quadros próprios e recuperação, com textura2x e display físico preservado', () => {
  registrarPilotoDoLenhador(piloto);
  expect(spriteDoLenhadorPiloto('woodcutter','trabalhar','s',0,.95,tem)?.frame).toBe('woodcutter/trabalhar/s/0009');
  expect(spriteDoLenhadorPiloto('woodcutter','trabalhar','s',0,1.6,tem)?.frame).toBe('woodcutter/trabalhar/s/0000');
  expect(entrada.tamanho.map(n=>n*entrada.escalaDeExibicao)).toEqual([96,160]);
  expect(Object.keys(dados.frames)).toHaveLength(33);
});
test('textura não carregada mantém fallback', () => {
  registrarPilotoDoLenhador(piloto);
  expect(spriteDoLenhadorPiloto('woodcutter','andar','s',0,0,()=>false)).toBeNull();
});


test('prepara prévias de corte e caminhada por passos reais da simulação', async () => {
  const { cenarioOraculo, comProdutorOcupado } = await import('./helpers/producao-cenario');
  const { tilesDeW1 } = await import('./helpers/mata-curta');
  const { gameData } = await import('../src/sim/data');
  const { especieNoTile } = await import('../src/sim/caatinga');
  const { canPlace } = await import('../src/sim/placement');
  const { step } = await import('../src/sim/tick');
  const { salvar } = await import('../src/sim/save');
  const { direcaoDoTrabalho } = await import('../src/render/acao-de-unidade');



  const { mkdirSync, writeFileSync } = await import('node:fs');
  let s = cenarioOraculo(), corte = false, andar = false;
  // Cenário de depuração com mata curta: um juazeiro existente e casa ao norte dele.
  // Mantém a exigência de direção sul REAL, sem alterar direção ou FSM do trabalhador.
  const alvo = tilesDeW1(s,gameData).find(k => {const [gx,gy]=k.split(',').map(Number);return especieNoTile(gx!,gy!,s.recursos[k]!)==='presente';});
  expect(alvo).toBeDefined();
  const [tx,ty]=alvo!.split(',').map(Number);
  s={...s,recursos:Object.fromEntries(Object.entries(s.recursos).filter(([k,r])=>r.tipo!=='tree'||k===alvo))};
  let casa: {gx:number;gy:number}|null=null;
  for(let dy=0;dy<3&&!casa;dy++)for(let dx=0;dx<5&&!casa;dx++){
    const gx=tx!+dx,gy=ty!-6+dy;
    if(canPlace(s,'woodcutters',gx,gy).ok)casa={gx,gy};
  }
  expect(casa).not.toBeNull();
  s=comProdutorOcupado(s,{tipo:'woodcutters',id:'casa-previa',unidade:'lenhador-previa',...casa!},gameData);
  s=step(s,[{type:'SetBuildingPaused',predio:'w1',pausado:true},{type:'SetBuildingPaused',predio:'w2',pausado:true}]);
  const dir = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output'; mkdirSync(dir,{recursive:true});
  for (let i=0;i<4000 && (!corte || !andar);i++) {
    s = step(s,[]);
    for (const u of Object.values(s.unidades.porId)) {
      if (u.tipo !== 'woodcutter') continue;
      const next = u.fsmData.caminho?.[0];
      const action = !corte && u.fsm === 'colhendo' && direcaoDoTrabalho(s,u) === 's' ? 'corte'
        : !andar && next && next.gx === u.gx && next.gy > u.gy ? 'andar' : null;
      if (action) {
        writeFileSync(dir+'/lenhador-piloto-'+action+'.save.txt',salvar(s));
        writeFileSync(dir+'/lenhador-piloto-'+action+'.json',JSON.stringify({id:u.id,gx:u.gx,gy:u.gy,tick:s.tick}));
        if (action==='corte') corte=true; else andar=true;
      }
    }
  }
  writeFileSync(dir+'/lenhador-piloto-cenario-diagnostico.json',JSON.stringify({alvo,casa,unidades:s.unidades,jobs:s.jobs,predios:s.predios},null,2));
  expect({corte,andar}).toEqual({corte:true,andar:true});
},20000);
