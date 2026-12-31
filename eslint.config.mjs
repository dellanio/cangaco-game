import js from '@eslint/js';
import tseslint from 'typescript-eslint';

// J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES (R1): as funcoes de Math que o padrao NAO obriga a dar o mesmo bit em todo motor.
// Permitidas em sim/: sqrt, abs, floor, ceil, round, trunc, sign, min, max, imul, fround.
export const FUNCOES_DE_MATH_PROIBIDAS = [
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
  'exp', 'expm1', 'log', 'log1p', 'log2', 'log10', 'pow', 'cbrt', 'hypot',
];

// Invariantes 1 e CLAUDE.md 9: o que src/sim/ nunca importa.
const IMPORTS_PROIBIDOS_NA_SIM = [
  { group: ['phaser', 'phaser/*'],
    message: 'Invariante 1: src/sim/ nao pode importar phaser.' },
  { group: ['**/render/**', '**/ui/**', '**/input/**'],
    message: 'sim/ nao depende de engine, render ou UI.' },
  { group: ['**/theme-*.json'],
    message: 'CLAUDE.md 9: sim/ nunca le o arquivo de tema.' },
];

// J-SAVE-LADO-DO-COMANDO (R6): "o jogador" deixou de ser uma constante dentro das regras. O lado vem do comando ou
// de um parametro; a constante so entra onde se monta o estado solo ou se define o padrao do R1.
const IMPORT_DO_LADO_DO_JOGADOR = {
  group: ['**/state'], importNames: ['LADO_DO_JOGADOR'],
  message: 'J-SAVE-LADO-DO-COMANDO: use o lado do comando (ou um parametro), nao LADO_DO_JOGADOR; so state, selectors, tick, save, cenario e fase o importam.',
};

export default tseslint.config(
  { ignores: ['dist/**', 'dist-three/**', 'dist-sertao/**', 'server/dist/**', 'node_modules/**', 'test-output/**', 'screenshots/**', '.claude/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // tools/ e scripts/ sao CommonJS de Node. Sem isto, `no-undef` de
    // js.configs.recommended reprova `require`, `module`, `process` e `console`
    // — e `scripts/verify.js` nao pode ser alterado para agradar o lint.
    files: ['**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        require: 'readonly', module: 'writable', process: 'readonly',
        console: 'readonly', __dirname: 'readonly', exports: 'writable',
      },
    },
    rules: {
      // require() e a forma correta de import em CommonJS, nao um estilo a
      // migrar — a regra e para ESM. scripts/verify.js e scripts/verify-gate.js
      // sao harness pre-existente que a sessao foi instruida a nao reescrever.
      '@typescript-eslint/no-require-imports': 'off',
      // catch {} vazio e o padrao deliberado de "ignora se o arquivo nao
      // existe" usado em scripts/verify.js (unlink de .verify-ok).
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  {
    // tools/shot.js roda em Node (fetch/setTimeout sao globais nativas do
    // Node 18+), mas tambem escreve closures que o Playwright serializa e
    // executa no browser (page.evaluate/waitForFunction) — la dentro `window`
    // e real, mesmo que o parser aqui nao saiba distinguir closure remota de
    // local. Escopo estreito: so estes arquivos, para nao esconder um erro de
    // `window` de verdade num script de Node comum.
    files: ['tools/shot.js', 'tools/shots/**/*.js', 'tools/determinismo.js', 'tools/carga-do-juiz.js', 'tools/medir-tick.js', 'tools/medida/**/*.ts'],
    languageOptions: {
      // `getComputedStyle` entrou pelo mesmo motivo de `window`, e com o mesmo
      // escopo: o roteiro da F06 MEDE o destaque do item ativo dentro de um
      // `page.$eval`, que roda no browser (BUG-A, parte 3).
      globals: {
        fetch: 'readonly', setTimeout: 'readonly', window: 'readonly',
        getComputedStyle: 'readonly',
      },
    },
  },
  {
    // F-DEV: as defesas do dev server rodam so em Node — `fetch` para perguntar
    // a porta, `setInterval` para vigiar o `npm` que chamou. Sem `window`: nada
    // aqui vai para o browser.
    files: ['tools/_servidor.js', 'tools/dev.js'],
    languageOptions: {
      globals: { fetch: 'readonly', setInterval: 'readonly' },
    },
  },
  {
    // K-ENTREGA-PLACAR: as ferramentas da reconstrucao sao modulos ES que rodam so em Node.
    files: ['tools/sertao/**/*.mjs'],
    languageOptions: {
      globals: {
        process: 'readonly', console: 'readonly', Buffer: 'readonly', URL: 'readonly', fetch: 'readonly',
        setTimeout: 'readonly', clearTimeout: 'readonly', performance: 'readonly',
      },
    },
  },
  {
    // K-ARTE-PILOTO-RECORTE: o estudio dos icones roda numa pagina, dirigida pelo Playwright.
    files: ['tools/sertao/golpe-na-tela.mjs', 'tools/sertao/mesa-que-abre.mjs', 'tools/sertao/retratos.mjs', 'tools/sertao/retratos/pagina.mjs', 'tools/sertao/navegador.mjs', 'tools/sertao/vistas.mjs', 'tools/sertao/prancha-gente.mjs', 'tools/sertao/medir-tela.mjs', 'tools/sertao/resposta.mjs', 'tools/sertao/sem-texto.mjs', 'tools/sertao/alocacao.mjs', 'tools/sertao/lote.mjs', 'tools/sertao/foto.mjs', 'tools/sertao/espera.mjs', 'tools/sertao/planos.mjs', 'tools/sertao/mundo.mjs', 'tools/sertao/ponteiro.mjs', 'tools/sertao/sala.mjs', 'tools/sertao/rastro.mjs', 'tools/sertao/aliados.mjs', 'tools/sertao/mao.mjs', 'tools/sertao/elenco.mjs', 'tools/sertao/golpes.mjs', 'tools/sertao/batalha.mjs', 'tools/sertao/movimento.mjs', 'tools/sertao/dois-clientes.mjs', 'tools/sertao/casas.mjs', 'tools/sertao/ciclo.mjs', 'tools/sertao/cadeias.mjs', 'tools/sertao/campanha.mjs', 'tools/sertao/paisagens.mjs', 'tools/sertao/medida.mjs', 'tools/sertao/desempenho.mjs', 'tools/sertao/telas.mjs', 'tools/sertao/teste-500ms.mjs', 'tools/sertao/sessenta-minutos.mjs', 'tools/sertao/som-da-partida.mjs', 'tools/sertao/paginas.mjs', 'tools/sertao/regua.mjs', 'tools/sertao/regua-antes.mjs', 'tools/sertao/pele-na-tela.mjs', 'tools/sertao/ceu-e-chao.mjs', 'tools/sertao/perfil-do-processador.mjs', 'tools/sertao/filme-de-perto.mjs', 'tools/sertao/hud/*.mjs'],
    languageOptions: { globals: { window: 'readonly', document: 'readonly', Event: 'readonly' } },
  },
  {
    // H-ARTE-SONS-APROVADOS: tools/baixar-sons.js baixa da pagina do som em Node (`fetch` nativo).
    files: ['tools/baixar-sons.js'],
    languageOptions: {
      globals: { fetch: 'readonly' },
    },
  },
  {
    // Mesmo caso do bloco acima, em bloco proprio para nao dar `document` e
    // `Image` aos roteiros de screenshot, que nao precisam: derivar-sprites.js
    // roda em Node (Buffer) e serializa UMA closure para o Chromium, onde
    // `Image` e `document` sao reais. Escopo de um arquivo so, para nao
    // esconder um `document` de verdade num script de Node comum.
    files: ['tools/derivar-sprites.js', 'tools/derivar-icones.js'],
    languageOptions: {
      globals: { Buffer: 'readonly', document: 'readonly', Image: 'readonly' },
    },
  },
  {
    // K-ENTREGA-JOGO-SEM-PHASER: a dependencia saiu; ninguem a traz de volta.
    files: ['**/*.ts', '**/*.mts', '**/*.js', '**/*.mjs'],
    rules: { 'no-restricted-imports': ['error', { patterns: [{ group: ['phaser', 'phaser/*'], message: 'O jogo nao usa mais o Phaser.' }] }] },
  },
  {
    files: ['src/sim/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      'no-restricted-imports': ['error', { patterns: [...IMPORTS_PROIBIDOS_NA_SIM, IMPORT_DO_LADO_DO_JOGADOR] }],
      'no-restricted-globals': ['error',
        { name: 'window', message: 'Invariante 1: sim/ roda em Node, sem DOM.' },
        { name: 'document', message: 'Invariante 1: sim/ roda em Node, sem DOM.' },
        { name: 'performance', message: 'Invariante 2: use o tick, nao o relogio.' },
      ],
      // Invariante 2 (determinismo): nenhuma fonte de nao-determinismo em sim/.
      'no-restricted-properties': ['error',
        { object: 'Math', property: 'random',
          message: 'Invariante 2: use o RNG semeado de sim/rng.ts.' },
        { object: 'Date', property: 'now',
          message: 'Invariante 2: use state.tick, nunca o relogio.' },
        // J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES (R1): so `+ - * /` e `sqrt` sao exatos pelo IEEE 754; o resto
        // das funcoes de Math pode dar outro ultimo bit em outro motor, e a partida em rede se separa.
        ...FUNCOES_DE_MATH_PROIBIDAS.map((property) => ({
          object: 'Math', property,
          message: 'J-SAVE-DETERMINISMO: Math.' + property + ' nao e exata em todo motor; use + - * / sqrt, ou um numero literal do dado.',
        })),
      ],
      'no-restricted-syntax': ['error',
        // R5: localeCompare depende da lingua do navegador; compare por < e > (unidade de codigo).
        { selector: "CallExpression[callee.property.name='localeCompare']",
          message: 'J-SAVE-DETERMINISMO: localeCompare depende da lingua do navegador; compare por < e >.' },
        // R1: o operador ** so com expoente inteiro (literal).
        { selector: "BinaryExpression[operator='**']:not([right.type='Literal'])",
          message: 'J-SAVE-DETERMINISMO: ** so com expoente inteiro literal.' },
        { selector: "BinaryExpression[operator='**'][right.type='Literal'][right.raw=/[.eE]/]",
          message: 'J-SAVE-DETERMINISMO: ** so com expoente inteiro literal.' },
        { selector: "AssignmentExpression[operator='**=']",
          message: 'J-SAVE-DETERMINISMO: **= nao; use * .' },
      ],
    },
  },
  {
    // R6: os unicos arquivos de src/sim/ que podem importar LADO_DO_JOGADOR. Configurar a regra para o caso
    // legitimo (CLAUDE.md §10), nao ampliar exclusao: as outras proibicoes de import continuam valendo.
    files: [
      'src/sim/state.ts', 'src/sim/selectors.ts', 'src/sim/tick.ts', 'src/sim/save.ts', 'src/sim/cenario.ts', 'src/sim/fase.ts',
    ],
    rules: {
      'no-restricted-imports': ['error', { patterns: IMPORTS_PROIBIDOS_NA_SIM }],
    },
  },
  {
    // Convencao de parametro/variavel intencionalmente nao usado: prefixo
    // `_`. Usada em sim/tick.ts, onde `Command` ainda e `never` (F02) e o
    // parametro `_commands` existe so para fixar a assinatura do contrato.
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_',
      }],
    },
  },
);
