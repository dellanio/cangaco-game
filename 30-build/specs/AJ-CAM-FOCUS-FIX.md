# AJ-CAM-FOCUS-FIX — foco livre do relógio
Modo POC; builder t_3876436d; base7c0417aa0567c48a8ac435647be9131299b297fd; SDD anterior ao código.
1. Deslocar somente acessório Three para baixo da área do relógio/legenda, sem elevar z-index sobre a UI original.
2. Três botões e ângulo permanecem inteiramente no canvas; foco por Tab visível e sem interseção com relógio em1440×900 e390×844. Em tela estreita, empilhar o acessório para não invadir a barra.
3. Preservar rótulos, Tab/Enter/Espaço, yaw±30/passo5/clamp/reset0, panzoom e lifecycle; não ocultar relógio/HUD/labels/serf.
Arquivos: exclusivamente src/three/camera/controls.css; este documento. controls.ts não necessário.
Fora: UI original, sim/data/input/regras/assets, benchmark/008V, testes originais, preview5201/5199/backend, candidato anterior.
Validação: builds normais próprios + smoke focal de teclado/captura desktop/mobile após liberação QA; sem suíte/lint/unit/e2e do builder.
Entrega patch allowlisted em clone.mig/aj-cam-focus-fix, portas5335/5336 temporárias; INT coordenada e retesteQA obrigatórios antes de publicar.
