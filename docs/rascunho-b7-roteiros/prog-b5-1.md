- **Bloco B5 — prédios e economia.** Aceites em `BUILD_PLAN.md`, commit `f0d821e1`, antes do código.
  - **K-TELA-CHAO-NA-PLACA (o retalho do chão ia para o lugar errado da textura) — defeito do B4, já enviado em `be8a9f56`.** O piso da Feira e a
    água do Açude apareciam cobertos de terra na prancha.
    - **Causa, verificada no fonte do Three 0.180:** `WebGLTextures.updateTexture` conta as faixas de atualização de quatro em quatro números, seja qual for
      o número de canais. O relevo tem dois canais e mandava a faixa contada de dois em dois: a altura chegava à placa em outra célula.
    - **Por que passou no B4:** os testes olhavam o vetor na memória, que estava certo. Ninguém lia a textura de volta.
    - **Conserto:** `materia/retalho.ts` conta como o Three conta. Um teste refaz a conta dele, e `palco.chaoErradoNaPlaca()` lê a textura da placa e
      compara com a memória; o roteiro das casas, que entra no commit
      seguinte, exige zero ponto errado em cada prancha.
    - **Verificado na placa (RTX 3060), na mesma câmera, com a Feira e o Açude:** com a conta antiga reposta na página, 601 pontos do relevo diferentes dos
      nossos; com a conta nova, 0. Nas duas fotos abertas, a terra que cobria metade do pátio da Feira some.
  - **K-COMBATE-GOLPE-NA-OBRA-FICA (só simulação).** Obreiro martelando repunha de graça a vida que o soldado tirava, e a obra não caía. No KaM o esforço
    e o dano são contas separadas (`src/houses/KM_Houses.pas:1173-1176`, `:1251`, `:1296-1325`). A obra passa a guardar a ferida; sem golpe, o campo não existe
    e as contas ficam iguais às de antes.
    - **O portão deste commit falhou três vezes só por tempo** (5 testes, 3, depois 1 teste e 1 preparo; sempre testes diferentes), com a CPU entre 90% e 100%
      por programas de outras sessões e o `cpu-guard` do operador ligado. **Medido:** o teste do roçado (F18) levou 6,2 s dentro do portão, contra o prazo de
      5 s, e 1,9 s sozinho, com a mesma mudança; ontem, na corrida folgada, 2,8 s. Os cinco arquivos rodados sozinhos deram 28 de 28. A mudança não os
      deixou lentos. **Nenhum prazo foi alargado:** o portão passou a esperar a CPU ficar abaixo de 45% por meio minuto e a rodar com dois processos.
      Passou: 363 arquivos, 2.876 testes, 417 s (com três processos e a máquina disputada, 685 s).
    - **Verificado:** 10 cenários e gravações jogados na árvore de antes (`f0d821e1`) e na de depois, 93 hashes iguais e 0 diferentes. Nada foi regravado.
