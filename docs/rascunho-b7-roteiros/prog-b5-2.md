  - **K-ARTE-TRINTA-PREDIOS (trinta silhuetas).** Pranchas em contorno, chuva e seca, a 80, 44 e 22 px por célula, abertas e criticadas em
    `evidencias/casas/critica.md`, com o que separa cada um dos 18 pares mais parecidos.
    - **Medido:** o par mais apertado é Armazém × Casa do Coronel, com 0,877 da área em comum a 44 px, contra o teto de 0,88. É pouca folga, e está dito na crítica.
    - **O gerador não era reprodutível, desde o piloto do B3.** Duas rodadas do mesmo script davam 30 arquivos diferentes: `mathutils.noise.noise_vector`,
      que empena as paredes, sorteia o deslocamento a cada processo. Trocado por três leituras de `noise.noise` em pontos fixos (`malha.py`). **Verificado:**
      prédios, mercadorias, plantas e gente gerados duas vezes, 0 arquivo diferente. Nove modelos de outras famílias (padre, toco, sete mercadorias)
      estavam gravados por uma versão anterior dos scripts e foram refeitos.
  - **K-OBRA-ESTADOS-DO-PREDIO.** Sete estados na prancha: planta, nivelando, obra, pronto, avariado, em chamas e ruína. A chama nasce em três lugares do telhado,
    tirados do modelo, e nunca em água ou superfície lisa.
    - **A Mina de Ferro punha fogo no trilho.** O modelo refeito mudou os pontos sorteados, e dois focos caíram no chão, a 0,04 célula um do outro. Agora
      face mais baixa que 0,25 não pega fogo (`focos.ts`, `RENTE`).
  - **K-PRODUCAO-CICLO-VISIVEL.** Rua do moinho cortada em (40,31) no passo 128. No passo 747 ele ainda produz (3 milhos, 3 fubás). No 1510 está parado com 5
    fubás, causa `saida-cheia`, roda parada e placa de fubá. Religada a rua, no 1828 a saída está vazia e ele voltou a moer.
  - **K-TELA-PELE-DE-CORDEL.** 37 imagens novas do HUD (801 KiB), montadas por `tools/sertao/hud.py` a partir de 24 gravuras. Duas execuções dão os mesmos bytes.
    A lista `pele-pendente.json` ficou vazia: nenhuma imagem antiga na página nova.
    - **Texto que não se lia, achado nas fotos:** abas em letra de 6 px com o losango por cima do nome, "Mercenários" partido no meio, o cadeado em cima do
      nome das casas e nomes com reticências em Distribuição. Corrigido só na página nova (`src/three/sertao/interface/pele.css`); `/` e `/three.html` ficam como estavam.
    - **Verificado:** `tools/sertao/pele-na-tela.mjs` mede cada rótulo em 14 telas, a 1366×768 e 1920×1080: 28 fotos, nenhum cortado ou partido.
  - **Custo:** 0 crédito do Meshy. 24 gravuras geradas pelo Codex.
  - **K-TRANSPORTE-CADEIAS-FILMADAS: ABERTO.** (preencher só depois de passar)
    - **O primeiro plano parou a vila.** Medido com uma sonda, passo a passo: três obras de uma vez e uma pedra por célula de rua levaram a pedra a 0 no passo
      2000, com a pedreira a uma pedra de ficar pronta. Do passo 3000 ao 8000 nada mudou. Com a pedreira primeiro a vila anda, e o limite passa a ser a madeira:
      o lenhador aceitava um lugar com uma árvore só. O plano novo tem duas pedreiras, dois lenhadores (três árvores ao alcance) e duas obras por vez, e
      faz as 28 mercadorias até o passo 26.149. Quatro ordens comparadas até o passo 40.000: 23, **28**, 23 e 26 mercadorias. Nas de uma obra por vez, o veio
      perto da vila deu os seus 45 carvões, ouro e ferro gastaram quase tudo, e nenhuma arma de ferro saiu.
