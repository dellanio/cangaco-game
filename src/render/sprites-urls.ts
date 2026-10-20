/// <reference types="vite/client" />
// A referencia acima e o que da tipo a `import.meta.glob`. Fica NESTE arquivo,
// nao em `tsconfig.json`: o glob mora so aqui, e o tipo deve morar junto.
/**
 * As URLs dos sprites, resolvidas pelo Vite em tempo de build.
 *
 * Isolado num arquivo so porque `import.meta.glob` e do bundler: o resto de
 * `render/` recebe este mapa por parametro e continua testavel em Node, sem
 * Vite. E o unico arquivo do projeto que fala com o bundler.
 *
 * So `assets/sprites/` entra: a base de `assets/base/` e registro de geracao
 * (1536x1024, megabytes) e NAO vai para o bundle.
 *
 * Arquivo que o manifesto declara e o glob nao resolveu simplesmente nao e
 * carregado — e o que impede um 404, que o runner de screenshot trata como
 * reprovacao da feature inteira.
 */
const modulos = import.meta.glob(['../../assets/sprites/**/*.png', '!../../assets/sprites/previas/**'], {
  // I-TELA-VISUAL-PINTADO-PADRAO: as candidatas da previa (lajedo, pedreira, serra principal) nao entram no
  // build; ouro e ferro entram por import explicito em `camada-pintada-padrao.ts`.
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** Caminho como o manifesto escreve (`sprites/storehouse/x.png`) -> URL servida. */
export const urlsDeSprites: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(modulos).map(([chave, url]) => [chave.replace('../../assets/', ''), url]),
);
const atlases = import.meta.glob('../../assets/sprites/**/*.json', { eager: true, import: 'default' }) as Record<string, object>;
export const dadosDosAtlases: Readonly<Record<string, object>> = Object.fromEntries(
  Object.entries(atlases).map(([caminho, dado]) => [caminho.replace('../../assets/', ''), dado]),
);

/**
 * H-TELA-CAMADA-DE-SOM — os arquivos de som aprovados (`assets/sons/`), pelo mesmo caminho do
 * manifesto (`sons/x.ogg`). Sem arquivo, o mapa e vazio e todo som e silencio.
 */
const sons = import.meta.glob('../../assets/sons/**/*.{ogg,mp3,wav}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const urlsDeArquivosDeSom: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(sons).map(([caminho, url]) => [caminho.replace('../../assets/', ''), url]),
);
