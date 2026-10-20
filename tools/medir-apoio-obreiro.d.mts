interface Imagem { readonly width:number; readonly height:number; readonly data:Uint8Array }
interface Config { readonly pe:number; readonly faixaSolaPx:number; readonly buscaApoioPx:number; readonly alfa:number }
export function medirApoio(quadros:readonly Imagem[],config:Config):{deslocamento:number;erroMedio:number}[][];
