import type { Command } from '../sim/commands';
import type { GameState } from '../sim/state';
import type { Laco } from '../laco';
declare global { interface Window {
 __mig?:{enviar(c:Command):void;estado():GameState;substituir(s:GameState):void;laco:Laco};
 __migRender?:{calls:number;triangles:number;frames:number;frameMs:number[];modelos:number;erros:string[];bounds?:Record<string,number[]>;projetar?:(t:{gx:number;gy:number})=>{x:number;y:number};centrar?:(t:{gx:number;gy:number})=>void};
} }
export {};
