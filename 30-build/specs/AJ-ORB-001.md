# AJ-ORB-001 — órbita livre ortográfica

Modo POC; autorização D-t_d90e6d44; base a9415b09dd29d2fd6c779e40665a0d04ad1b6f21 conferida no HEAD95 e candidate pai, sem divergência. Execução inline com spec curta; testes permanentes pertencem ao QA.

1. Meio+arrastar no canvas normaliza yaw em (−180,180], 0,4°/px, e limita elevação a [15,88] (cima aumenta); captura, preventDefault e cancelamento completo, sem autoscroll nem entrada de comandos/roda/navegação durante o gesto.
2. Raio hypot(70,42), pivô/zoom preservados; yaw0 e atan2(70,42) conservam exatamente a posição canônica (0,70,42); reset restaura ambos ângulos sem pan/zoom. Estado só de apresentação.
3. Botões nativos sem disabled giram 15°, mostram yaw · inclinação e explicam o gesto; pan só Espaço+arrastar/navegação existente.
4. Picking por câmera atual, retângulos por projeção na tela, previews, zoom no ponteiro, minimapa AABB dos quatro cantos e overlays existentes continuam vinculados à câmera; sombra amplia footprint em baixa elevação sem alterar materiais/assets.
5. Allowlist: src/three/projecao.ts; src/three/camera/{yaw,controls,selection}.ts; src/three/camera/controls.css; src/three/game.ts; src/three/partida.ts (somente se necessário); novos helpers src/three/camera/**, incluindo shadow.ts para frustum; esta SDD e uma cláusula §4 CLAUDE.md pela ferramenta patch.
6. Fora de escopo: sim/data/regras/grid, UI/input originais, Phaser, assets/catálogo/lock/testes existentes, perspectiva/voo/subsolo/raio-x; oclusão natural em vista rasante e AJCF-R03 são riscos aceitos.

## Execução e prova
- [x] Evoluir orientação/projeção/controles e gesto capturado, sem duplicar AJ-CAM.
- [x] Revisar picking, seleção, previews, pan/zoom, minimapa/overlays e sombra; cancelar foco/captura/visibilidade.
- [x] npm run build e npm run build:three exit0; smoke focal com entrada real de mouse, matriz 0/90/180 × 15/59/88, prints comparáveis ao canônico, sem suíte permanente do builder.
- [x] Commits convencionais, INTEGRACAO.patch, logs/prints/riscos em 40-verificacao/migracao/aj-orb-001; encerrar portas5341/5342; complete libera INT t_6603b59c. Não publicar5201.

## Resultado do builder
Builds normal/Three e smokes central/matriz/suplementar concluídos com exit0. Evidências: `D:/projetos/fabrica/pianco-3d-spike/40-verificacao/migracao/aj-orb-001/`. Matriz: 9 orientações; seleção1/Shift2/caixa27 igual nos dois sentidos; rua6tiles e planta. Projeção canônica exata e cena sem diferença de pixels fora dos controles HTML. Suplemento com Chromium em janela/Xvfb confirmou blur nativo (`isTrusted=true`), pan de tela, zoom pela coordenada real do WheelEvent, minimapa em ponto não encoberto e perda de captura.

A única tentativa protegida de patch no CLAUDE.md foi recusada por timeout de aprovação; arquivo intacto, sem contorno. Trecho e erro em `CLAUDE-CLAUSULA-PENDENTE.txt` nas evidências e comentário na raiz t_d90e6d44, conforme fallback autorizado. Oclusão rasante e AJCF-R03 mantidos. `selection.ts` e `partida.ts` reaproveitados sem edição; alterações efetivas restritas à SDD, game.ts, projecao.ts, controls.ts/css, yaw.ts e helpers camera/orbit.ts e camera/shadow.ts.
