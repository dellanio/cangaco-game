/**
 * I-TELA-VISUAL-PINTADO-PADRAO: o conjunto pintado que vale na URL normal e no build, sem `arte=pintada`.
 *
 * E um subconjunto de `civis-pintados-piloto.ts` (que segue so do dev server, com as 29 unidades e as
 * mercadorias). Aqui entra o que a homologacao deu como pronto: o Obreiro (repouso, andar e trabalhar),
 * a vegetacao, a agua, o solo, os cultivos, o carvao, a jazida, a mina de ferro, a serra oeste e o ouro e
 * o ferro centrais. Ficam de fora, de proposito: as outras unidades e o Carregador (so pose parada), a carga
 * pintada, o lajedo, a serra principal e o predio candidato da Pedreira.
 *
 * ZERO import de `civis-pintados-piloto.ts`: ele arrasta os atlas das 28 unidades para o build.
 */
import config from '../../data/previa-correcoes-pintadas.json';
import { atlasDoObreiroSpriteCook, obreiroSpriteCookPintado } from './obreiro-spritecook-pintado-piloto';
import { texturaDoApoioDaSerra } from './apoio-geologico-serra-piloto';
import { iconesDaMinaPintada, minaDeFerroPintada, sombrasDaMinaPintada } from './mina-ferro-pintada-piloto';
import { iconesDaJazidaPintada, jazidaDeCarvaoPintada, sombrasDaJazidaPintada } from './jazida-carvao-pintada-piloto';
import { texturasDaSerraOeste } from './serra-oeste-pintada-piloto';
import { texturasDoCarvaoNoChao } from './carvao-no-chao-pintado-piloto';
import { texturasDaCanaJuvenilPintada } from './cana-juvenil-pintada-piloto';
import { texturasDaCanaMaduraPintada } from './cana-madura-pintada-piloto';
import { texturasDoMilhoJuvenilPintado } from './milho-juvenil-pintado-piloto';
import { texturasDoMilhoMaduroPintado } from './milho-maduro-pintado-piloto';
import { texturasDoChaoAradoPintado } from './chao-arado-pintado-piloto';
import { texturasDoSoloSecoPintado } from './solo-seco-pintado-piloto';
import { texturasDaAguaPintada } from './agua-pintada-piloto';
import { texturasDoTocoPintado } from './toco-pintado-piloto';
import { texturasDaArvoreDerrubadaPintada } from './arvore-derrubada-pintada-piloto';
import { texturasDaVegetacaoPintada } from './vegetacao-pintada-piloto';
import ouroCentralUrl from '../../assets/sprites/previas/correcoes/ouro-central.png?url';
import ferroCentralUrl from '../../assets/sprites/previas/correcoes/ferro-central.png?url';
import { chaveDoIcone } from './icone-da-mercadoria';
import type { EntradaDeAsset, Manifesto } from './manifesto';
import type { Regioes } from './previa-correcoes-pintadas';

/**
 * Os icones de mercadoria pintados (os 29 do manifesto mais `grapes`), de `assets/sprites/mercadorias-pintadas/`,
 * copia byte a byte de `assets/depuracao/pintados/mercadorias/` (que o piloto e os testes antigos seguem lendo).
 */
const arquivosDasMercadorias = import.meta.glob('../../assets/sprites/mercadorias-pintadas/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const urlsDasMercadoriasPadrao: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(arquivosDasMercadorias).map(([caminho, url]) => [caminho.replace(/^.*\/([^/]+)\.png$/, '$1'), url]),
);
const iconesDasMercadorias: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(urlsDasMercadoriasPadrao).map(([id, url]) => [chaveDoIcone(id), url]),
);

/** As regioes da camada de minerais externos que viraram padrao (o resto e previa de dev). */
export const REGIOES_PADRAO: Regioes = ['ouro', 'ferro'];
/** E as que seguem so como previa de dev: lajedo e serra principal. */
export const REGIOES_DA_PREVIA: Regioes = ['lajedo', 'principal'];
/** Unico tipo de unidade pintado com ciclos (repouso, andar e trabalhar); a morte continua a legada. */
export const unidadesPadrao: readonly string[] = ['laborer'];

export const manifestoPadrao = { versao: 1, assets: [obreiroSpriteCookPintado] } as unknown as Manifesto;
export const atlasesPadrao = [atlasDoObreiroSpriteCook];

const urlsDosMinerais: Readonly<Record<string, string>> = {
  'previa-correcao:ouro-central': ouroCentralUrl,
  'previa-correcao:ferro-central': ferroCentralUrl,
};
const base: Readonly<Record<string, string>> = {
  ...texturaDoApoioDaSerra, ...texturasDaSerraOeste, ...texturasDoCarvaoNoChao, ...texturasDaVegetacaoPintada,
  ...texturasDaArvoreDerrubadaPintada, ...texturasDoTocoPintado, ...texturasDaAguaPintada, ...texturasDoSoloSecoPintado,
  ...texturasDoChaoAradoPintado, ...texturasDoMilhoMaduroPintado, ...texturasDoMilhoJuvenilPintado,
  ...texturasDaCanaMaduraPintada, ...texturasDaCanaJuvenilPintada,
};
/**
 * O chao do canavial e o do milho arado com o tint de terra roxa (`groundTint`): as mesmas URLs, nenhum PNG novo.
 * Sem as quatro fontes do milho, nao ha alias e o canavial fica com o chao de sempre.
 */
const fontesDoMilho = config.ground.map((g) => base[`terreno:campoArado:${g.state}`]);
const chaoDoCanavial: Readonly<Record<string, string>> = fontesDoMilho.every(Boolean)
  ? Object.fromEntries(config.ground.map((g, i) => [`terreno:campoCana:${g.state}`, fontesDoMilho[i]!]))
  : {};

export const extrasPadrao: {
  readonly predios: readonly EntradaDeAsset[];
  readonly sombrasDePredio: Readonly<Record<string, typeof sombrasDaMinaPintada.iron_mine>>;
  readonly iconesDePredio: Readonly<Record<string, string>>;
  readonly texturas: Readonly<Record<string, string>>;
  readonly urlsDasMercadorias: Readonly<Record<string, string>>;
} = {
  predios: [jazidaDeCarvaoPintada, minaDeFerroPintada],
  sombrasDePredio: { ...sombrasDaJazidaPintada, ...sombrasDaMinaPintada },
  iconesDePredio: { ...iconesDaJazidaPintada, ...iconesDaMinaPintada },
  texturas: { ...base, ...urlsDosMinerais, ...chaoDoCanavial, ...iconesDasMercadorias },
  urlsDasMercadorias: urlsDasMercadoriasPadrao,
};
