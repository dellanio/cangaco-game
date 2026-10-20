# Impedimentos da camada visual pintada — auditoria de 2026-10-19

Estado conferido na branch `codex-unidades-pintadas`, a partir do commit `4ac9f5bd`. Este documento registra dependencias de entrega; nao altera aceites nem concede mais geracoes. O objetivo integral continua incompleto. A retirada das outras 28 unidades da fila de geracao foi decisao posterior do operador; somente o Builder foi reaberto e integrado com as fontes SpriteCook fornecidas.

## O que a auditoria confirma

O mapa atual tem **13 fontes de ouro e 22 de ferro**. A configuracao efetivamente consumida pelo render pintado cobre somente **2 ouros e 2 ferros**, na serra oeste. Os outros **11 ouros e 20 ferros** ainda nao recebem os novos corpos/indicadores regionais. Isso e cobertura de configuracao, nao uma nova captura de runtime. A prova anterior da serra oeste permanece no dossie proprio.

Evidencia reproduzivel: `docs/homologacao/2026-10-19-pendencias-minerais.json`. O JSON inclui coordenadas, linhas reais do terreno, hashes do mapa, das regras de recursos e do manifesto normal. Script acessorio: `D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/auditoria-pendencias-20261019/auditar-pendencias-minerais.mjs`.

## Dependencia descoberta nos afloramentos externos

| Area real | Minerio | Pedra extraivel intercalada | Terreno na caixa |
|---|---|---|---|
|87..93,96..98|5 ouros|7 fontes `rock`|rocha, montanha e grama|
|108..112,98..100|4 ferros|6 fontes `rock`|rocha, montanha e grama|

Os nove minerais externos nao constituem duas montanhas independentes prontas para receber um corpo permanente que oculte tudo. As caixas contêm **13 fontes de pedra extraivel**, alem de terreno permanente e tiles de grama. Em `data/resources.json`, `rock` bloqueia passo/construcao e desaparece ao esgotar (`regime: nunca`). Ouro e ferro continuam atravessaveis. Nao mudar nenhuma dessas regras para encaixar um desenho.

Uma futura arte regional precisa separar o corpo permanente do terreno, os indicadores de minerio e cada volume de pedra extraivel. Nao esconder as fontes `rock` com um corpo permanente; nao apagar esses volumes por soma da area; nao eliminar grama por uma caixa retangular. O problema de retirada localizada e juncao nativa, que reprovou o lajedo, tambem precisa ser resolvido aqui. Esta auditoria NAO diz que qualquer novo desenho e matematicamente impossivel; demonstra por que estes nove pontos nao sao uma frente isolada que permita contornar o bloqueio do desgaste.

## Matriz de encerramento

| Exigencia | Estado atual | Evidencia / impedimento |
|---|---|---|
|Unidades civis e militares|Parcial; novas geracoes retiradas da fila pelo operador|Inventario das 29 identidades; bases/repousos nao equivalem a todos os ciclos novos. Builder SpriteCook `d70cdc2c`, morte legada.|
|Arvores, cactos, macambira, seca, crescimento, corte e toco|Entregas no piloto; sem nova integracao na main|Dossies individuais e assets pintados existentes; nao confundir piloto com modo normal.|
|Agua, solo seco e terreno do milho|Entregas no piloto|Dossies de agua, solo seco e chao arado; topologia preservada.|
|Milho e cana, idades das plantas|Entregas no piloto|Dossies adulto/juvenil; nao encerram o terreno do canavial.|
|Terreno do canavial|Bloqueado por duas fontes reprovadas|Segunda costura15.234375 acima do limite15; nenhuma terceira autorizada.|
|Predio da Pedreira|Bloqueado por duas fontes reprovadas|Zonas/ancoras dinamicas nao coincidem; nao deslocar ancoras para acomodar candidata reprovada.|
|Lajedo com desgaste localizado|Bloqueado antes de runtime|Intacta2/2; atlas gera plataformas separadas. 13centros/13zeros corretos nao aprovam juncao.|
|Predios da Jazida de Carvao e Mina de Ferro|Entregues no piloto|Dossies2026-10-19-jazida-carvao-pintada.md e mina-ferro-pintada.md; nao implicam novas serras prontas.|
|Carvao no chao|Entregue no piloto|Dossie2026-10-19-carvao-no-chao-pintado.md.|
|Serra oeste, apoio e quatro veios locais|Entregues no piloto|`d80c7b04` e `b38aa2a1`; 39tiles,2ouros/2ferros.|
|Ouro central|Incompleto, tecnicas encerradas apos duas reprovas|Corpo isolado apto; composicao de veios, inclusoes nativas e reflexos nao aprovados.|
|Ferro central|Bloqueado por duas bases insuficientes|Primeira sem seis faces uteis; segunda fora do envelope. Nao encolher veios nem mudar limite.|
|Serra principal|Bloqueada por duas fontes sem encaixe|418/453+51externos e443/453+56externos nas buscas limitadas; nao aplicar com mascara.|
|Nove minerais externos|Incompletos; dependencia de desgaste e geografia auditada|Cinco ouros+sete rock e quatro ferros+seis rock. Nao foram entregues por esta auditoria.|
|Garimpo fisicamente conectado a montanha|Dependencia de posicionamento/simulacao|Fixture93,104 fica a6tiles do ouro93,98 e4da montanha; canPlace nao exige encosto. `src/sim/` protegido nesta frente.|
|Integracao final e entrega integral|Nao concluida|Main intocada; sem rebase/merge/push. Somente rapido/dirigidos, por ordem do operador.|

## Fronteira para continuar

O plano `docs/planos/2026-10-18-camada-visual-completa.md` exige, para o canavial, "Se2tentativas reprovarem,guardar candidatas/medidas,registrar bloqueio e seguir frente independente,sem afrouxar limites". O mesmo plano limita a Pedreira, o lajedo, os corpos centrais e a serra principal. `CLAUDE.md` proibe afrouxar verificacoes para passar. As fontes reprovadas nao passam a ser aptas porque o operador concedeu aprovacoes antecipadas do escopo.

Para retomar as frentes bloqueadas, e necessario um contrato posterior de tecnica/fonte/orcamento ou fontes externas novas fornecidas pelo operador, com avaliacao anterior a integracao. Isso nao autoriza aumentar limite, reutilizar reservas proibidas, restaurar fontes rejeitadas, mover o desenho para fingir conexao ou alterar a simulacao. Nenhuma dessas excecoes foi executada. Sem perguntas durante esta execucao autonoma: as dependencias ficam registradas para homologacao.
