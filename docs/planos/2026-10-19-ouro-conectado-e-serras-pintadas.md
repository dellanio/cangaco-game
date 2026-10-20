# Ouro conectado e serras pintadas — auditoria de geometria

Data: 2026-10-19. Worktree codex-unidades-pintadas, HEADd46c64a6. Leitura de mapa, manifesto, colocação e save reproduzível; não é entrega de arte ou alteração de simulação.

## Garimpo

A fixture real cenarioDaCadeiaDoOuro posiciona go1/gold_mine em(93,104),footprint2x1. No save test-output/carvao-pintado-presente.save.txt, estado completo. Distância de Chebyshev do footprint até o ouro mais próximo:6tiles, recurso(93,98),terreno rocha. Montanha permanente mais próxima:4tiles,por exemplo(97,100). Não são tiles adjacentes; uma fachada128x128 não cria contato físico entre essas regiões.

src/sim/placement.ts:canPlace verifica terreno transitável,recurso bloqueante,roçado,sobreposição,ruas,porta e vão entre prédios; não exige encosto de minas em veio/montanha. data/production.json:gold_mine.colheita.alcance_tiles6,aDistancia:true. A produção pode funcionar a distância. Portanto garantir que todo garimpo produtivo fique colado exige contrato de posicionamento ou decisão explícita sobre estrutura longa de ligação. Não deslocar prédio no render nem inventar ponte/túnel de seis tiles para aparentar conclusão. Sem autorização para alterar src/sim nesta frente:registrar dependência,manter comportamento e seguir arte independente. A conexão do garimpo continua INCOMPLETA.

## Componentes reais do mapa sertao-128

Conectividade cardinal,coordenadas de terreno versionadas:

- Serra oeste:39tiles montanha,bbox(8,32),6x7. Cinco colunas completasx8..12 emy32..38 e coluna orientalx13 emy35..38. Ferro:(13,35),(13,36);ouro:(13,37),(13,38). Esta é uma formação permanente única;recurso esgotado remove veio,não o terreno montanha.
- Serra principal:453tiles montanha,bbox(88,84),32x36. Exige arte/integração própria nessa escala;não repetir o protótipo pequeno por tile.
- Afloramento ouro central:6tiles montanha,bbox(57,82),3x2.
- Afloramento ferro central:6tiles montanha,bbox(63,84),3x2.
- Ouro adicional sobre rocha na saia da serra:componentes(87,96)2x1,(89,97)2x1 e(93,98)1x1. Somar esse grupo à leitura geológica regional;essa camada não é a mesma do terreno montanha.
- Lajedo da vila:13tiles rock,bbox(22,26),5x5,forma em losango irregular. Outros componentes rock chegam a29tiles em8x8. Extração rock exige cinco volumes e retirada localizada;esta é outra formação,com contrato já existente.

## Estratégia da próxima formação

Começar a serra permanente do oeste como UM corpo por componente39tiles,sem replicar mini-serras. Base pintada com geologia contínua;veios locais próprios de ouro e ferro,legíveis sem texto. A quantidade dos recursos controla os indicadores;zero retira o indicador daquele tile e conserva a montanha permanente. Arte do lajedo/desgaste e restante das serras não ficam automaticamente entregues. Provar estados mistos de esgotamento na mesma formação em vez de trocar uma imagem global pela soma dos recursos.

A primeira base e seus estados são uma etapa do objetivo integral,não substituição por imagem de conceito. A integração exige consumidor por componente,camadas e exclusão dos blocos antigos somente na região coberta,com cache por tick/partida e controles normais. Fora dessa região,mantém fallback até as próximas formações. Não declarar o mapa completo com apenas a serra oeste.

## Conferência de 2026-10-19 antes da serra principal

A auditoria em `docs/planos/2026-10-19-geometria-mineral-remanescente.json` registra o hash do mapa e a conectividade cardinal real. A serra principal de453tiles tem **dez fontes de ferro e nenhuma fonte de ouro sobre montanha**. Fora dos componentes de montanha há cinco fontes de ouro e quatro de ferro sobre rocha. Elas são afloramentos minerais da saia,com camada própria;não podem ser esquecidas nem contadas como veios dentro da montanha. O conjunto completo do mapa soma13fontes de ouro e22de ferro. Esta conferência não muda o mapa nem resolve a conexão do prédio do garimpo.
