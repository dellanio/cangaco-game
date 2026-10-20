# Homologacao das oito novas bases civis — 2026-10-18

Galeria local: http://127.0.0.1:5194/ . Arquivo: D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-20261018/galeria.html . Pasta das fontes, prompts, derivados e relatorios: a mesma da galeria.

Sao BASES ESTATICAS candidatas, nao unidades animadas completas e nao arte integrada ao jogo. Originais gerados nativamente, cinco vistas por id e tres rumos derivados por espelho. Cabecas descobertas em sete; apenas o Roceiro usa chapeu neste grupo. Revisao independente: aptas a homologacao DE BASE. O operador aprova/reprova a identidade; animacoes e integracao continuam pendentes.

Antes de cada uma: assets/sprites/units/<id>/<id>.png na branch. Depois: original e derivados na pasta externa identidades-20261018/<id>/. Versao aceita para prova: original-2 no Pedreiro/Roceiro, original-1 nos demais. Os primeiros originais do Pedreiro com chapeu e do Roceiro com enxada abaixo dos pes permanecem reprovados, preservados e fora da prova atual.

| Id e nome | Depois (relativo a pasta externa) | Aprovar / reprovar |
|---|---|---|
| stonemason — Cabra da Pedreira | stonemason/original-2.png; stonemason/derivados/base.png | |
| woodcutter — Lenhador | woodcutter/original-1.png; woodcutter/derivados/base.png | |
| carpenter — Carpina | carpenter/original-1.png; carpenter/derivados/base.png | |
| farmer — Roceiro | farmer/original-2.png; farmer/derivados/base.png | |
| baker — Forneiro | baker/original-1.png; baker/derivados/base.png | |
| animal_breeder — Criador | animal_breeder/original-1.png; animal_breeder/derivados/base.png | |
| butcher — Carneador | butcher/original-1.png; butcher/derivados/base.png | |
| fisherman — Pescador | fisherman/original-1.png; fisherman/derivados/base.png | |

Provas abertas pelo autor e revisor: capturas/bases-zoom-0.5.png, bases-zoom-1.png, bases-zoom-2.png (cada uma tres solos x dois tints); capturas/bases-oito-rumos-zoom2.png. Nao sao capturas da simulacao: composicao de prova usa somente sprites/solos existentes. Rosto, ponteiro, faca e dentes de serrote perdem detalhe em0,5; o operador deve avaliar a leitura de profissao pela silhueta/roupa/ferramenta.

Verificado:25testes dos PNGs candidatos e19testes dirigidos do repositorio sairam0. Pendente: homologacao artistica, animacoes completas, mascara de faccao, export final/master de producao e integracao dos novos ids no piloto. Nao alterar assets/manifest.json por esta prova.

## Aplicacao aprovada em 2026-10-18

O operador aprovou as oito bases da galeria e autorizou aplica-las. Elas agora estao no piloto DEV do jogo, somente em repouso; nao representam ciclos animados completos. Fontes e derivados versionados em assets/base/units/pintados-bases e assets/sprites/units/pintados-bases. Atlas combinados no manifesto do piloto preservam as animacoes anteriores.

Previa da sessao: http://127.0.0.1:5198/test-output/bases-pintadas-preview.html. Evidencia em screenshots/I-TELA-BASES-PINTADAS-NO-JOGO-{1,2,3}-bases-pintadas-no-jogo-zoom-{2,1,0.5}.png. Testes dirigidos38/38; verify:rapido124/124; roteiro0. Revisao independente visual aprovada. Sem merge na main.
