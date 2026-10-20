# I-TELA-COBERTURA-SERRA-PINTADA — diagnóstico geométrico do apoio

O corpo da serra oeste deixa11dos39centros bloqueados sem pixels opacos, e não cobre nenhum pixel das células8,38e13,38. A proposta de retirar todo o chão mineral e deixar somente solo seco não está validada. Esta auditoria é uma etapa de preparação da nova arte; não encerra o contorno reprovado.

## Reproduzir

Na worktree codex-unidades-pintadas:

```powershell
node tools/auditar-cobertura-serra.mjs D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/cobertura-serra-pintada-20261019
node tools/trava-de-testes.js npx vitest run tests/I-TELA-COBERTURA-SERRA-PINTADA.test.ts
```

O JSON ao lado deste documento registra hashes/registro e a tabela completa. O SVG técnico externo exibe o PNG real e percentuais por célula; o PNG anotado mostra cruzes e bordas vermelhas nos centros descobertos, verdes nos demais. Ambos são diagramas de medição, não arte candidata nem captura de jogo. Principal abriu serra-oeste-cobertura-diagnostico.png. Não usar a sobreposição como referência de geração.

## Resultado e limites

-39tiles;28centros cobertos;11descobertos,alfa0..2.
-440886pixels alfa>=128 dentre638976projetados (cerca69%).
-Duas células inteiramente sem cobertura do corpo:8,38e13,38.
-Seis testes dirigidos passaram;verify:rapido0,6testes/1arquivo,45s;tipos/lint/dados0.
-A guarda exigirCentrosCobertos recusa o corpo atual. Sondas opacas/transparentes,fora do canvas,alfa127/128 e deslocamento de anchor comprovam o comportamento.

O alfa mede a projeção do PNG com o registro do render; não mede a superfície3D. Nem centro coberto nem uma porcentagem global prova estética ou topologia. A auditoria não altera o jogo, não homologa a serra e não afrouxa o aceite das duas tentativas anteriores. A solução visual permanece pendente de novo apoio geológico e revisão de runtime.
