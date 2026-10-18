import js from '@eslint/js';
import tseslint from 'typescript-eslint';

// J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES (R1): as funcoes de Math que o padrao NAO obriga a dar o mesmo bit em todo motor.
// Permitidas em sim/: sqrt, abs, floor, ceil, round, trunc, sign, min, max, imul, fround.
export const FUNCOES_DE_MATH_PROIBIDAS = [
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
  'exp', 'expm1', 'log', 'log1p', 'log2', 'log10', 'pow', 'cbrt', 'hypot',
];

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'test-output/**', 'screenshots/**', '.claude/**'] },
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
    files: ['tools/shot.js', 'tools/shots/**/*.js', 'tools/determinismo.js'],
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
    files: ['src/sim/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['phaser', 'phaser/*'],
            message: 'Invariante 1: src/sim/ nao pode importar phaser.' },
          { group: ['**/render/**', '**/ui/**', '**/input/**'],
            message: 'sim/ nao depende de engine, render ou UI.' },
          { group: ['**/theme-*.json'],
            message: 'CLAUDE.md 9: sim/ nunca le o arquivo de tema.' },
        ],
      }],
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
