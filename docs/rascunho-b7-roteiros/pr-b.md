  - **K-TELA-PELE-DE-CORDEL.** 37 imagens novas do HUD (801 KiB), montadas por `tools/sertao/hud.py` a partir de 24 gravuras geradas pelo Codex. Duas execuções dão os mesmos bytes.
    A lista `pele-pendente.json` ficou vazia: nenhuma imagem antiga na página nova.
    - **Texto que não se lia, achado nas fotos:** abas em letra de 6 px com o losango por cima do nome, "Mercenários" partido no meio, o cadeado em cima do
      nome das casas e nomes com reticências em Distribuição. Corrigido só na página nova (`src/three/sertao/interface/pele.css`); `/` e `/three.html` ficam como estavam.
    - **Verificado:** `tools/sertao/pele-na-tela.mjs` mede cada rótulo em 14 telas, a 1366×768 e 1920×1080: 28 fotos, nenhum cortado ou partido.
