# Obreiro pintado — fontes fornecidas pelo operador

As 25 imagens canônicas vieram de `D:/projetos-pessoal/cangaco-game-teste-spritecook/assets/base/units/laborer-spritecook-pintado/`, em 2026-10-19. A pasta de origem não foi alterada. O operador informou possuir licença do SpriteCook e forneceu as imagens para uso no projeto.

O `registro.json` original identifica os assets e jobs do SpriteCook. Foram preservados o rosto, o capacete de couro, o avental, as luvas, as botas e a marreta. A variante `base_v2.png`, com picareta, não foi usada. Nenhuma chamada de geração ou consumo de crédito foi feito nesta integração.

Derivação reproduzível: `node tools/trava-de-testes.js node tools/derivar-obreiro-spritecook.mjs`. Configuração numérica em `data/obreiro-spritecook-pintado.json`. O registro `derivacao.json` contém os hashes, as fontes de cada quadro e as transformações aplicadas. Os PNGs originais são intactos. Recorte, redução uniforme com média de área em alfa premultiplicado e translação rígida produzem os derivados; não houve deformação dos membros nem pintura/limpeza de alfa.

O master é 2×; o atlas de jogo usa quadros de 96×96, corpo parado de 81 px e pés na linha 90. Há uma pose de repouso, oito quadros de caminhada e oito de cada ação de trabalho, em cinco direções canônicas. As três direções oeste são espelhadas pelo consumidor existente. `trabalhar` é um alias do ciclo de martelar. A morte permanece legada, preservada pixel a pixel e identificada no manifesto; não é uma animação pintada nova.

A integração se restringe ao piloto DEV `?arte=pintada`. Não altera o manifesto de produção, o Serf, as outras unidades nem a simulação. Revisão e evidências: `docs/homologacao/2026-10-19-obreiro-spritecook.md`.
