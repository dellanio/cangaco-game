import { modelarPredio } from './predios/perfis';
// O acervo: tudo o que vem de arquivo, carregado antes de a partida abrir. O manifesto manda; falta de peca e erro com o
// nome dela, nunca caixa calada.
import { carregarModelo } from './materia/glb';
import type { Modelo } from './materia/glb';
import { carregarPoses, juntarPoses } from './gente/poses';
import type { Poses } from './gente/poses';
import { carregarTexturas } from './materia/texturas';
import type { Texturas } from './materia/texturas';
import { PASTA, recursosDoGrupo } from './manifesto';

export interface Acervo {
  readonly texturas: Texturas;
  readonly plantas: ReadonlyMap<string, Modelo>;
  readonly predios: ReadonlyMap<string, Modelo>;
  readonly mercadorias: ReadonlyMap<string, Modelo>;
  readonly gente: ReadonlyMap<string, Modelo>;
  /** Muro, casario, portao e o resto do que da cara as fases (`mundo/paisagem.ts`). */
  readonly cenario: ReadonlyMap<string, Modelo>;
  /** Os desenhos das mercadorias, para as placas do mapa. */
  readonly icones: ReadonlyMap<string, HTMLImageElement>;
  readonly poses: { readonly pe: Poses; readonly montado: Poses };
  descartar(): void;
}

export async function carregarAcervo(): Promise<Acervo> {
  const juntar = async (grupo: string): Promise<Map<string, Modelo>> =>
    new Map(await Promise.all(recursosDoGrupo(grupo).filter((r) => r.arquivo.endsWith('.glb')).map(async (r) => [r.nome, await carregarModelo(PASTA + r.arquivo, r.id)] as const)));
  const imagens = async (grupo: string): Promise<Map<string, HTMLImageElement>> => new Map(await Promise.all(recursosDoGrupo(grupo).map(async (r) => {
    const img = new Image();
    img.src = PASTA + r.arquivo;
    await img.decode().catch(() => { throw new Error(`imagem ${r.id} nao abriu`); });
    return [r.nome, img] as const;
  })));
  const [texturas, plantas, predios, mercadorias, gente, cenario, pe, montado, icones] = await Promise.all([
    carregarTexturas(`${PASTA}texturas/`, 4), juntar('plantas'), juntar('predios'), juntar('mercadorias'), juntar('gente'), juntar('cenario'),
    carregarPoses(`${PASTA}gente/pe.poses`, 'pe'), carregarPoses(`${PASTA}gente/montado.poses`, 'montado'), imagens('icones-mercadorias'),
  ]);
  for (const [tipo, modelo] of predios) predios.set(tipo, modelarPredio(modelo));
  const poses = juntarPoses(pe, montado);
  return {
    texturas, plantas, predios, mercadorias, gente, cenario, icones, poses,
    descartar() { texturas.descartar(); poses.pe.textura.dispose(); for (const m of [plantas, predios, mercadorias, gente, cenario].flatMap((g) => [...g.values()])) for (const g of m.niveis) g.dispose(); },
  };
}
