import {describe,it,expect} from 'vitest';
import cfg from '../docs/planos/2026-10-18-producao-unidades-pintadas.json';
import unidades from '../data/units.json';
describe('I-ARTE-UNIDADES-PINTADAS-COMPLETAS — decisao de chapeus e status honestos',()=>{
 it('as fichas das29unidades so permitem chapeu nos tres ids autorizados pelo operador',()=>{
  const ids=[...unidades.civis.tipos,...unidades.militares.tipos,...unidades.mercenarios.tipos].map(u=>u.id);
  expect(cfg.unidades.map(u=>u.id).sort()).toEqual([...ids].sort());expect(new Set(cfg.unidades.map(u=>u.id)).size).toBe(ids.length);
  expect(cfg.unidades.filter(u=>u.usaChapeu).map(u=>u.id).sort()).toEqual(['farmer','laborer','serf']);
  for(const u of cfg.unidades)expect(u.usaChapeu,u.id).toBe(cfg.regraChapeus.includes(u.id));
 });
 it('bases candidatas e bloqueios nao contam como unidades animadas concluidas ou integradas',()=>{
  expect(cfg.basesNovas).toBe(8);expect(cfg.unidades.filter(u=>u.base==='candidata-apta-homologacao')).toHaveLength(cfg.basesNovas);
  expect(cfg.unidadesComAnimacoesCompletas).toBe(0);expect(cfg.personagensTratados).toBe(10);
  for(const u of cfg.unidades){expect(u.integrada).toBe(false);expect(u.homologacao).toBe('pendente');
   if(u.base==='candidata-apta-homologacao'){expect(u.tamanho).toEqual([64,96]);expect(u.anchor).toEqual([.5,1]);expect(u.pe).toBe(90);expect(u.direcoes).toBe(8);expect(u.sha256).toMatch(/^[a-f0-9]{64}$/);expect(u.animacoes).toBe('planejado');}
  }
  for(const id of ['serf','laborer'])expect(cfg.unidades.find(u=>u.id===id)!.animacoes).toBe('caminhada-bloqueada');
 });
});
