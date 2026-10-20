import type { SombraDoAsset } from './sombra-do-asset';
import type { EntradaDeAsset, Manifesto } from './manifesto';
import type { CargaNasMaos } from './carga-nas-maos';

interface DepuracaoRegistrada {
  readonly manifesto: Manifesto;
  readonly texturas?: Readonly<Record<string,string>>;
  readonly predios?: readonly EntradaDeAsset[];
  readonly sombrasDePredio?: Readonly<Record<string, SombraDoAsset>>;
  readonly iconesDePredio?: Readonly<Record<string, string>>;
  readonly urlsDasMercadorias?: Readonly<Record<string,string>>;
  readonly cargaNasMaos?: CargaNasMaos;
  readonly atlas: { readonly chave: string; readonly url: string; readonly dados: object };
  readonly atlases?: readonly { readonly chave: string; readonly url: string; readonly dados: object }[];
}
let registro: DepuracaoRegistrada | null = null;
/** A entrada da página registra o módulo dinâmico antes de iniciar o Phaser. */
export function registrarDepuracao(dados: DepuracaoRegistrada): void { registro = dados; }
export function depuracaoRegistrada(): DepuracaoRegistrada | null { return registro; }
/**
 * Os tipos de unidade com arte pintada registrada. I-TELA-VISUAL-PINTADO-PADRAO: quem decide se a unidade usa
 * o atlas pintado e o registro, nao a URL; a entrada registra o padrao (so o Obreiro) e o dev server pode trocar.
 */
export function unidadesNoRegistro(): readonly string[] {
  return registro?.manifesto.assets.filter((a) => a.tipo === 'unidade').map((a) => a.id) ?? [];
}
