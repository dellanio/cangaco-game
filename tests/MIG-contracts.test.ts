import { expect, it } from 'vitest';
import { estadoNovo, escolhaDaUrl } from '../src/escolha-da-partida';
import { criarSessao } from '../src/sessao';
import { criarLaco } from '../src/laco';
import { step } from '../src/sim/tick';
import type { Command } from '../src/sim/commands';
import { estoqueDosArmazens } from '../src/sim/selectors';
import { criarFerramenta } from '../src/input/ferramenta';
import { criarEntradaDoMapa } from '../src/input/colocar';
import { aberturaDaFaseA, comandosNoTick, criarMedidor } from './helpers/abertura';
it('MIG-A mode-entry-parity',()=>{
 for(const modo of ['livre','escaramuca'] as const) expect(estadoNovo(escolhaDaUrl(`?${modo}`) as {modo:typeof modo})).toEqual(estadoNovo({modo}));
});
it('MIG-A wood-stone-delivery: marcos MIG-B',()=>{
 let s=estadoNovo({modo:'livre'}); const a=aberturaDaFaseA(s), m=criarMedidor(s,a);
 for(let t=0;t<4500;t++){s=step(s,comandosNoTick(s,a,t));m.observar(s);}
 const r=m.resultado(); expect(r.recusas).toEqual([]);
 // K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA: eram 1853 e 2019; do passo 171 em diante o ocioso nao sai mais pela quina do armazem,
 // e as obras mudam de ordem (medido: a pedreira fica pronta no 741, e nao no 1156; o lenhador no 665, e nao no 482)
 expect(r.marcos['primeira-entrega:stone']).toBe(1526); expect(r.marcos['primeira-entrega:timber']).toBe(1884);
 expect(r.entregueAoArmazem['stone']).toBe(15); expect(r.entregueAoArmazem['timber']).toBe(16);
});
it('MIG-A training-formation-peace',()=>{
 const s=estadoNovo({modo:'escaramuca'}), t=step(s,[{type:'EnqueueTraining',predio:'p2',unidade:'woodcutter'}]);
 expect(t.treino['p2']?.length).toBe(1); expect(estoqueDosArmazens(t)['gold']).toBe(20);
 const r=step(s,[{type:'TrainSoldier',predio:'p11',tipo:'militia',lado:1}]);
 expect(r.events.some(e=>e.type==='command-rejected'&&e.motivo==='em-paz')).toBe(true);
});
it('MIG-A gesture-command-parity',()=>{
 const f=criarFerramenta(), fila:Command[]=[], e=criarEntradaDoMapa(f,c=>fila.push(c));
 f.selecionarEstrada();e.aoClicar({gx:30,gy:33});e.aoArrastar({gx:33,gy:33});e.aoSoltar({gx:33,gy:33});
 expect(fila).toEqual([{type:'PlaceRoad',tiles:[{gx:30,gy:33},{gx:31,gy:33},{gx:32,gy:33},{gx:33,gy:33}]}]);
 expect(e.aoClicarDireito()).toBe(true);expect(f.modo).toBe('nenhum');expect(fila.length).toBe(1);
});
it('MIG-A render-does-not-advance-state',()=>{
 const a=criarSessao(estadoNovo({modo:'livre'})), b=criarSessao(estadoNovo({modo:'livre'}));
 const l=criarLaco({tickMs:100,velocidades:[1,3],velocidadePadrao:1,nascerPausado:true,passo:()=>a.passo()});
 const before=JSON.stringify(a.estado);l.tique(0);l.tique(1000);l.alfa();expect(JSON.stringify(a.estado)).toBe(before);
 l.avancar(20);for(let i=0;i<20;i++)b.passo();expect(a.estado).toEqual(b.estado);
});
