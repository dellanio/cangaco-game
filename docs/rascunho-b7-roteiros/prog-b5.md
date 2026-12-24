- **Bloco B5 — prédios e economia.** Aceites em `BUILD_PLAN.md`, commit `f0d821e1`, antes do código.
  - **K-TELA-CHAO-NA-PLACA (o retalho do chão ia para o lugar errado da textura) — defeito do B4, já enviado em `be8a9f56`.** O piso da Feira e a
    água do Açude apareciam cobertos de terra na prancha.
    - **Causa, verificada no fonte do Three 0.180:** `WebGLTextures.updateTexture` conta as faixas de atualização de quatro em quatro números, seja qual for
      o número de canais. O relevo tem dois canais e mandava a faixa contada de dois em dois: a altura chegava à placa em outra célula.
    - **Por que passou no B4:** os testes olhavam o vetor na memória, que estava certo. Ninguém lia a textura de volta.
    - **Conserto:** `materia/retalho.ts` conta como o Three conta. Um teste refaz a conta dele, e `palco.chaoErradoNaPlaca()` lê a textura da placa e
      compara com a memória; `casas.mjs` exige zero ponto errado em cada prancha.
  - **K-COMBATE-GOLPE-NA-OBRA-FICA (só simulação).** Obreiro martelando repunha de graça a vida que o soldado tirava, e a obra não caía. No KaM o esforço
    e o dano são contas separadas (`src/houses/KM_Houses.pas:1173-1176`, `:1251`, `:1296-1325`). A obra passa a guardar a ferida; sem golpe, o campo não existe
    e as contas ficam iguais às de antes.
    - **O portão deste commit falhou três vezes só por tempo** (5 testes, 3, depois 1 teste e 1 preparo; sempre testes diferentes), com a CPU entre 90% e 100%
      por programas de outras sessões e o `cpu-guard` do operador ligado. **Medido:** o teste do roçado (F18) levou 6,2 s dentro do portão, contra o prazo de
      5 s, e 1,9 s sozinho, com a mesma mudança; ontem, na corrida folgada, 2,8 s. Os cinco arquivos rodados sozinhos deram 28 de 28. A mudança não os
      deixou lentos. **Nenhum prazo foi alargado:** o portão passou a esperar a CPU ficar abaixo de 45% por meio minuto e a rodar com dois processos.
      Passou: 363 arquivos, 2.876 testes, 417 s (com três processos e a máquina disputada, 685 s).
    - **Verificado:** 10 cenários e gravações jogados na árvore de antes (`f0d821e1`) e na de depois, 93 hashes iguais e 0 diferentes. Nada foi regravado.
  - **K-ARTE-TRINTA-PREDIOS (trinta silhuetas).** Pranchas em contorno, chuva e seca, a 80, 44 e 22 px por célula, abertas e criticadas em
    `evidencias/casas/critica.md`, com o que separa cada um dos 18 pares mais parecidos.
    - **Medido:** o par mais apertado é Armazém × Casa do Coronel, com 0,876 da área em comum, contra o teto de 0,88. É pouca folga, e está dito na crítica.
    - **O gerador não era reprodutível, desde o piloto do B3.** Duas rodadas do mesmo script davam 30 arquivos diferentes: `mathutils.noise.noise_vector`,
      que empena as paredes, sorteia o deslocamento a cada processo. Trocado por três leituras de `noise.noise` em pontos fixos (`malha.py`). **Verificado:**
      prédios, mercadorias, plantas e gente gerados duas vezes, 0 arquivo diferente. Nove modelos de outras famílias (padre, toco, sete mercadorias)
      estavam gravados por uma versão anterior dos scripts e foram refeitos.
  - **K-OBRA-ESTADOS-DO-PREDIO.** Sete estados na prancha: planta, nivelando, obra, pronto, avariado, em chamas e ruína. A chama nasce em três lugares do telhado,
    tirados do modelo, e nunca em água ou superfície lisa.
  - **K-PRODUCAO-CICLO-VISIVEL.** Rua do moinho cortada em (40,31) no passo 128. No passo 747 ele ainda produz (3 milhos, 3 fubás). No 1510 está parado com 5
    fubás, causa `saida-cheia`, roda parada e placa de fubá. Religada a rua, no 1828 a saída está vazia e ele voltou a moer.
  - **K-TELA-PELE-DE-CORDEL.** 37 imagens novas do HUD (801 KiB), montadas por `tools/sertao/hud.py` a partir de 24 gravuras. Duas execuções dão os mesmos bytes.
    A lista `pele-pendente.json` ficou vazia: nenhuma imagem antiga na página nova.
  - **Custo:** 0 crédito do Meshy. 24 gravuras geradas pelo Codex.
  - **K-TRANSPORTE-CADEIAS-FILMADAS: ABERTO.** (preencher só depois de passar)
    - **O primeiro plano parou a vila.** Medido com uma sonda, passo a passo: três obras de uma vez e uma pedra por célula de rua levaram a pedra a 0 no passo
      2000, com a pedreira a uma pedra de ficar pronta. Do passo 3000 ao 8000 nada mudou. Com a pedreira primeiro a vila anda, e o limite passa a ser a madeira:
      o lenhador aceitava um lugar com uma árvore só. O plano novo tem duas pedreiras, dois lenhadores (três árvores ao alcance) e duas obras por vez, e
      faz as 28 mercadorias até o passo 26.149. Quatro ordens comparadas até o passo 40.000: 23, **28**, 23 e 26 mercadorias. Nas de uma obra por vez, o veio
      perto da vila deu os seus 45 carvões, ouro e ferro gastaram quase tudo, e nenhuma arma de ferro saiu.
