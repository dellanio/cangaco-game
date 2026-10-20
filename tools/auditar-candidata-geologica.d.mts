export interface CaixaGeologica { readonly x:number;readonly y:number;readonly w:number;readonly h:number;readonly foot:number;readonly area:number;readonly edge:number }
export interface MedidasGeologicas {readonly size:readonly number[];readonly alpha1:CaixaGeologica;readonly alpha128:CaixaGeologica;readonly alpha250:CaixaGeologica;readonly greyFraction:number}
export function medirCandidataGeologica(imagem:{readonly width:number;readonly height:number;readonly data:Uint8Array}):MedidasGeologicas;
export function avaliarCandidataGeologica(medidas:MedidasGeologicas,limites:{readonly bordaAlfa1Max:number;readonly fracaoCinzaMin:number}):{readonly rasterApto:boolean;readonly falhas:readonly string[]};
