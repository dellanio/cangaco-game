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
