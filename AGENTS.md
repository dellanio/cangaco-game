# AGENTS.md

Comece por `docs/HANDOFF.md`: o resumo do projeto, o estado em 2026-10-17 e o que está aberto. Depois leia o
`CLAUDE.md` inteiro: as regras dele valem para você (as três invariantes da simulação, o fluxo de sessão, a Definition
of Done e as camadas de teste).

Diferenças porque você não é o Claude Code:

- CLAUDE.md fala de hooks do Claude, subagentes, /bug e /codex. Nada disso existe para você; ignore essas partes. O
  hook `pre-push` do git (`.githooks/pre-push`) existe e vale para todos.
- NUNCA escreva em test-results.json. O portão que o protege só funciona no Claude Code. Rode `npm run verify`, mostre a
  saída, e pare: quem marca a feature é o operador.
- Não mexa em `.claude/`.
- Uma feature por vez: o aceite no `BUILD_PLAN.md` num commit próprio, antes do código; depois o código, o teste, a
  evidência, o `PROGRESS.md` e o commit. `npm run verify:rapido` verde antes de cada commit e de todo push (confira o
  código de saída; não use `| tail` antes do commit).
- Se aparecer uma situação que o plano ou o GDD não cobre, não improvise: escreva a pergunta em `PROGRESS.md`
  (`## Perguntas em aberto`) e siga com o que não depende dela.
- Se um teste, o lint ou o typecheck reprovar, a correção nunca é desativar, ignorar, excluir ou afrouxar a
  verificação. Corrija o código ou pare e reporte.
