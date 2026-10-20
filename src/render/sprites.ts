import { manifestoComPrediosPintados } from './predios-pintados-manifesto';
/**
 * A ponte entre o manifesto (dado) e o loader do Phaser (engine).
 *
 * Aqui, e so aqui, o JSON do manifesto vira `Manifesto` tipado; `manifesto.ts`
 * continua sem import nenhum e recebe tudo por parametro.
 */
import manifestoJson from '../../assets/manifest.json';
import type { Manifesto } from './manifesto';
import { chaveDeTextura } from './manifesto';
import { urlsDeSprites, dadosDosAtlases } from './sprites-urls';
import { chaveDoAtlas } from './animacao-de-unidade';
import { depuracaoRegistrada } from './registro-de-depuracao';
import { chaveDoIcone, entradasDosIcones } from './icone-da-mercadoria';
import type { IconesDeMercadoria } from './icone-da-mercadoria';

/**
 * O `as unknown as` existe porque o TypeScript infere `number[]` para os campos
 * do JSON, e `footprint`/`tamanho`/`anchor` sao tuplas de dois. O formato de
 * verdade e conferido em teste (tests/F17f-manifesto.test.ts), que le o arquivo
 * do disco e checa campo a campo — inclusive contra o cabecalho dos PNGs.
 */
export const manifestoDoJogo = manifestoJson as unknown as Manifesto;
/** Somente a cena do piloto usa estas entradas; o normal continua exportado intacto. */
export const manifestoEfetivoDoJogo = manifestoComPrediosPintados(manifestoDoJogo, depuracaoRegistrada()?.predios);

export interface TexturaParaCarregar {
  readonly chave: string;
  readonly url: string;
}
export interface AtlasParaCarregar extends TexturaParaCarregar { readonly dados: object }
export function atlasesParaCarregar(manifesto: Manifesto = manifestoDoJogo,
  urls: Readonly<Record<string,string>> = urlsDeSprites,
  dados: Readonly<Record<string,object>> = dadosDosAtlases,
  /** D-ARTE-PIXEL-ART-MILITARES: chaves ja enfileiradas pela depuracao; o atlas dela vence o real. */
  jaNaFila: ReadonlySet<string> = new Set()): AtlasParaCarregar[] {
  return manifesto.assets.flatMap((a) => {
    if (a.tipo !== 'unidade' || !a.atlas || !dados[a.atlas] || jaNaFila.has(chaveDoAtlas(a.id))) return [];
    const atlas = dados[a.atlas] as { meta?: { image?: string } };
    const image = atlas.meta?.image;
    if (!image || image.includes('..') || image.includes('/') || image.includes('\\')) return [];
    const caminho = a.atlas.slice(0, a.atlas.lastIndexOf('/') + 1) + image;
    const url = urls[caminho];
    return url ? [{ chave: chaveDoAtlas(a.id), url, dados: dados[a.atlas]! }] : [];
  });
}

/** O que o `preload()` da cena tem de enfileirar: so o que o manifesto declara
 *  E o bundler resolveu. O resto fica placeholder, que e comportamento normal
 *  (§9) — e nao vira 404.
 *
 *  F-SPR: todo tipo do manifesto (predio, terreno, recurso, vegetacao, unidade),
 *  com a chave `<tipo>:<id>:<estado>` — para predio, a mesma de antes. Manifesto e
 *  URLs por parametro so para o teste provar o lado do arquivo que falta. */
export function texturasParaCarregar(
  manifesto: Manifesto = manifestoDoJogo,
  urls: Readonly<Record<string, string>> = urlsDeSprites,
  prediosSemArte: ReadonlySet<string> = new Set(),
  tiposPresentes?: ReadonlySet<string>,
  alternativas: Readonly<Record<string,string>> = depuracaoRegistrada()?.texturas ?? {},
): TexturaParaCarregar[] {
  const fila: TexturaParaCarregar[] = [];
  for (const entrada of manifesto.assets) {
    if (entrada.tipo === 'unidade' && tiposPresentes && !tiposPresentes.has(entrada.id)) continue;
    // BUG-ROTEIRO-D-TELA-03-MACHADO-COM-ICONE: o `?semArte` vale tambem para a pilha da mercadoria
    if ((entrada.tipo === 'predio' || entrada.tipo === 'pilha') && prediosSemArte.has(entrada.id)) continue;
    for (const [estado, rel] of Object.entries(entrada.estados)) {
      const chave = chaveDeTextura(entrada.tipo, entrada.id, estado);
      const url = alternativas[chave] ?? urls[rel];
      if (!url) continue;
      fila.push({ chave, url });
    }
  }
  return fila;
}

/**
 * `?semArte=<id>[,<id>]` na URL: os predios cuja arte o loader NAO traz, e que por
 * isso caem no placeholder do §9 — o retangulo e os seis estagios da obra. Existe
 * para o roteiro (F17e, F17f) exercitar o fallback sem depender de qual predio o
 * manifesto deixou sem arte: a arte nova deu PNG aos 28, e os dois roteiros
 * quebraram duas vezes por isso. Como o `?pausado`, nao e superficie de jogador.
 * BUG-ROTEIRO-D-TELA-03-MACHADO-COM-ICONE: o id de MERCADORIA tambem vale (o loader nao traz o icone nem
 * a pilha dela), pelo mesmo motivo: as 28 mercadorias ganharam icone.
 */
export function prediosSemArteDaBusca(busca: string): ReadonlySet<string> {
  const valor = new URLSearchParams(busca).get('semArte') ?? '';
  return new Set(valor.split(',').map((id) => id.trim()).filter((id) => id !== ''));
}

/** D-ARTE-01 — os icones de mercadoria do mesmo manifesto (`icones.mercadorias`). */
export const iconesDoJogo: IconesDeMercadoria | undefined = (() => {
  const icones = (manifestoJson as unknown as { icones?: { mercadorias?: IconesDeMercadoria; colheitas?: IconesDeMercadoria } }).icones;
  // G-TELA-ROCEIRO-NO-CAMPO: a colheita que nao e mercadoria (a cana) entra no mesmo mapa, so para o desenho
  return icones?.mercadorias === undefined ? undefined : { ...icones.mercadorias, ...(icones.colheitas ?? {}) };
})();

/** D-TELA-03a — os icones que o `preload()` enfileira, na chave `icone:<mercadoria>:mercadoria`.
 *  Como em `texturasParaCarregar`, so o que o bundler resolveu: o resto fica no texto ou no
 *  quadrado, que e o comportamento normal (§9). */
export function texturasDosIcones(
  icones: IconesDeMercadoria | undefined = iconesDoJogo,
  urls: Readonly<Record<string, string>> = urlsDeSprites,
  /** BUG-ROTEIRO-D-TELA-03-MACHADO-COM-ICONE: as mercadorias do `?semArte`, sem icone (o fallback do §9). */
  semArte: ReadonlySet<string> = new Set(),
  alternativas: Readonly<Record<string,string>> = depuracaoRegistrada()?.texturas ?? {},
): TexturaParaCarregar[] {
  return entradasDosIcones(icones).filter(([id]) => !semArte.has(id)).flatMap(([id, icone]) => {
    const url = alternativas[chaveDoIcone(id)] ?? urls[icone.arquivo];
    return url ? [{ chave: chaveDoIcone(id), url }] : [];
  });
}
