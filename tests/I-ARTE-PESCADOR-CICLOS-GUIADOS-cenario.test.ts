import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { cenarioDePescador, cenarioDePescadorDeUmCardume, cenarioDePescadorNoLagoGrande, comEspacoNaSaida } from './helpers/producao-cenario';
import { step } from '../src/sim/tick';
import { salvar } from '../src/sim/save';
import { direcaoDoTrabalho } from '../src/render/acao-de-unidade';
const dir = process.env['CANGACO_EVIDENCIA_DIR'] ?? 'test-output';
test('Pescador sai e anda L/O por pesca real; salva somente estados produzidos por step', () => {
  mkdirSync(dir,{recursive:true}); const seen = new Set<string>(); let pescou = false;
  const diagnostic = [];
  for (const criar of [cenarioDePescador, cenarioDePescadorDeUmCardume, cenarioDePescadorNoLagoGrande]) {
    let s = comEspacoNaSaida(criar(),'pesc1');
    for(let i=0;i<1000;i++) {
      s=step(s,[]); const u=s.unidades.porId['pescador']!; if(u.fsm==='colhendo') pescou=true;
      const path=u.fsmData.caminho; const next=path?.[0]; if(!next || next.gy!==u.gy || next.gx===u.gx) continue;
      const direction=next.gx>u.gx?'l':'o'; if(seen.has(direction)) continue;
      diagnostic.push({direction,tick:s.tick,fsm:u.fsm,gx:u.gx,gy:u.gy,path});
      if(u.fsm!=='indo_colher' && u.fsm!=='indo_comer') continue;
      seen.add(direction); writeFileSync(dir+'/ciclos-oito-pescador-andar-'+direction+'.save.txt',salvar(s));
      writeFileSync(dir+'/ciclos-oito-pescador-andar-'+direction+'.json',JSON.stringify({id:u.id,gx:u.gx,gy:u.gy,tick:s.tick,direction,fsm:u.fsm,path}));
    }
  }
  writeFileSync(dir+'/pescador-cenario-diagnostico.json',JSON.stringify({seen:[...seen],pescou,diagnostic},null,2));
  expect(pescou).toBe(true); expect([...seen].sort()).toEqual(['l','o']);
},20000);

test('inspeciona orientacao do oficio em tres cenarios reais de pesca, sem fabricar direcao', () => {
  const rows=[]; mkdirSync(dir,{recursive:true});
  for(const [label,criar] of [['pequeno',cenarioDePescador],['cardume',cenarioDePescadorDeUmCardume],['grande',cenarioDePescadorNoLagoGrande]] as const){
    let s=comEspacoNaSaida(criar(),'pesc1');
    for(let i=0;i<1000 && s.unidades.porId['pescador']!.fsm!=='colhendo';i++) s=step(s,[]);
    const u=s.unidades.porId['pescador']!;expect(u.fsm).toBe('colhendo');const direction=direcaoDoTrabalho(s,u);rows.push({label,direction,gx:u.gx,gy:u.gy,tick:s.tick,job:u.fsmData.tarefa});
    if(direction==='l'||direction==='o'||direction==='so'){
      writeFileSync(dir+'/ciclos-oito-pescador-oficio-'+direction+'.save.txt',salvar(s));
      writeFileSync(dir+'/ciclos-oito-pescador-oficio-'+direction+'.json',JSON.stringify({id:u.id,gx:u.gx,gy:u.gy,tick:s.tick,direction,label}));
    }
  }
  writeFileSync(dir+'/pescador-oficio-orientacoes.json',JSON.stringify(rows,null,2));console.log(JSON.stringify(rows));expect(rows).toHaveLength(3);expect(rows.map(r=>r.direction)).toEqual(['l','o','so']);
},20000);
