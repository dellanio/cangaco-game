import type { Command } from '../sim/commands';
import type { GameState } from '../sim/state';
import type { Laco } from '../laco';
declare global { interface Window {
 __mig?:{enviar(c:Command):void;estado():GameState;substituir(s:GameState):void;laco:Laco};
 __migRender?:{camadas?:()=>{name:string;objects:{name:string;visible:boolean;count:number|null;data:Record<string,unknown>}[]}[];calls:number;triangles:number;frames:number;frameMs:number[];modelos:number;erros:string[];bounds?:Record<string,number[]>;recursosVisiveis?:number;proxiesRecursos?:number;cabeca?:(id:string)=>{x:number;y:number}|null;visao?:()=>{side:number;revision:number;ready:boolean};descreverTile?:(gx:number,gy:number)=>{terreno:unknown;recurso:unknown}|null;guerra?:()=>Record<string,unknown>;projetar?:(t:{gx:number;gy:number})=>{x:number;y:number};centrar?:(t:{gx:number;gy:number})=>void;alturas?:()=>Record<string,number>;qualidade?:{medianaMs:number;ao:boolean}};
} }
export {};
