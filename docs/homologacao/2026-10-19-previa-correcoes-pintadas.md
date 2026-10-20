# Previa das correcoes pintadas — avaliacao do operador

Worktree `D:/projetos-pessoal/cangaco-game-codex-unidades-pintadas`,branch `codex-unidades-pintadas`. Aceite13b6e0e1 antes de copiar candidatas ou alterar codigo. Pedido explicito: ver Pedreira, terreno do canavial, lajedo e serras no jogo para decidir se aprova. Esta entrega e uma PREVIA EXPERIMENTAL;nenhuma candidata anteriormente reprovada vira arte final por estar visivel.

## Como abrir

Pagina de entrada no servidor exclusivo: http://localhost:5204/test-output/previa-correcoes.html . Clique em Abrir partida de avaliacao. O servidor5204 usa esta worktree e um armazenamento de navegador separado do5202;launcher so semeia o save quando nao existe partida neste endereco. Nao sobrescreve partida existente. Fonte da fixture e reproduzida pelo teste dirigido;launcher pelo `node tools/prever-correcoes-pintadas.mjs`.

URL do jogo: `/?gaveta=1&pausado&semNevoa&arte=pintada&depuracao=serf,laborer&previaCorrecoes=1`. Botoes no canto inferior direito localizam Pedreira,Canavial,Lajedo,Ouro,Ferro eSerra principal. Roda do mouse controla zoom;P retoma/pausa. A serra principal e maior que a tela no zoom minimo:arraste/navegue pelo mapa para ver seus extremos. Aviso permanente e lista de limitacoes tornam explicita a natureza experimental.

Sem previaCorrecoes=1,o piloto pintado mantem seus assets anteriores. Semarte=pintada,modo normal preservado. Ativacao exige o ramo DEV do piloto;build de producao nao foi executada neste lote. Main sem alteracoes/merge/push.

## O que foi aplicado nesta previa

- Pedreira:completo da fonte2,icone correspondente,ancoras proprias de bandeira/trabalho/estoque. Madeira ainda LEGADA,explicitamente indicada. Nao ha novo estado de obra aprovado.
- Canavial:quatro variantes da fonte2,sem modificar o limite antigo de costura ou esconder15.234375>15. Plantas/estagios anteriores preservados.
- Lajedo:treze partes nativas da intacta2,um dono por tile;zero retira apenas sua parte. Nao sao cinco volumes de desgaste:juncoes de plataformas e estados intermediarios continuam pendentes. Rochas/marcadores antigos sao ocultos somente nestes tiles e somente com a previa completa carregada.
- Ouro central:corpo2 eultima composicao experimental dosveios existentes;ferro central:corpo1 eposicoes experimentais dosveios. Quantidade e fase continuam lidas do estado;zero retira o veio,nao o corpo permanente.
- Serra principal:fonte2 no registro medido,sem mascara/deformacao. Continuam10centrosfaltando/56externos ocupados na busca registrada. Dez indicadores de ferro usam as quantidades reais. Nove minerais externos seguem anteriores;conexao fisica do garimpo nao foi inventada.

21PNGs experimentais em `assets/sprites/previas/correcoes/`. Originais,registro eproveniencia em `assets/base/previas/correcoes/`. Manifesto de auditoria separado `assets/depuracao/pintados/previa-correcoes-manifesto.json`;configuracao/hash/posicoes/limitacoes em `data/previa-correcoes-pintadas.json`. Nenhuma geracao nova. Fontes e pareceres reprovados externos permanecem preservados.

## Verificacao e ocorrencias

Seis testes especificos passaram:chavesDEV,hash/dimensoes/proveniencia,13donos/13zeros,troca local dosveios/corpos permanentes,isolamento do registro efixture real. A fixture junta Pedreira eCanavial pelos helpers existentes e conserva estradas dasduas cadeias;variantes de estoque1/5 sao fixtures artificiais identificadas,nao alegacao de cronologia de producao.

Primeira captura percorreu18vistas,mas falhou ao relerURLBlob liberada;corrigido o roteiro para guardar o Blob real e manter verificacaoSHA256. Uma rodada posterior saiu0com20capturas,mas revisao independente identificou Pedreira ausente e rocha velha sobre o lajedo. Causa confirmada:URL semgaveta abria partida nova;camada de rocha estava em vegetacaoDesenhada,alem de macico/fontes. Corrigidos sem mudar sim ou afrouxar verificacoes. Acrescentadas afirmacoes sobre fixture qprevia,textura daPedreira econtagem real delegados visiveis0. Uma leitura inicial usou o nome incorreto predios emvezde prediosDoEstado;corrigida,aassertiva permanece obrigatoria. Erros de sintaxe/tipos/lint nos arquivosnovos corrigidos,nenhuma regra desativada.

Rodada final,guardas,portao rapido e revisao das novas capturas registrados abaixo quando concluidos. Os verdes anteriores nao validam automaticamente a correcao da sobreposicao. Esta previa nao encerra objetivo integral nem prova arte final.

## Resultado final da previa

Rodada corrigida: **saida0,22capturas,80afirmacoes,0falhas,0erros de console**. Vistas1..18:Pedreira,Canavial,Lajedo,Ouro,Ferro,Serra principal emzooms2/1/.5.19/20:estoques artificiais1/5daPedreira.21:piloto semcandidatas;22:modo normal. SHA dos16PNGs regionais efetivamente carregados e do corpo daPedreira conferidos nosBlobs reais. Fixtureqprevia carregada pela gaveta,legadosVisiveis0 e passo despausado afirmados. Leitura/repintura nao aumenta emquadros pausados. JSON `test-output/previa-correcoes-no-jogo.json` e `test-output/I-TELA-PREVIA-CORRECOES-PINTADAS-shot.json`.

Revisao independente final `revisao_lajedo_atlas`: **APTO restrito a avaliacao experimental**. Reabriu oito capturas finais,confirmando Pedreira inteira,estoques1/5e lajedo semsobreposicao legada. Canavial,ouro,ferro e serra principal visiveis com aviso e botoes. Nao aprovou qualidade artistica,juncoes,encaixe geografico ou entrega final. Principal em.5mostra trecho amplo,naoformacaointeira;inspecionar extremos navegando. Principal abriu captura1atualizada daPedreira;nao alegar todas22abertas pelo principal.

Guardas dirigidas: **112testes/8arquivos,saida0** — F04,F17f,F-SPR,F-T1,Builder,serraoeste,apoio e chao semquadriculado. Portao rapido final: **saida0,44s,6testes relacionados/1arquivo**,typecheck/lint0,validate:data36arquivos/10fases/0erros. A ultima correcao depois do shot foi apenas a construcao imutavel das variantes do teste,sem alterar valores;seis testes regeneraram asmesmasfixtures. Manifesto experimental teve apenas metadados de footprint/anchor alinhados aos objetos,sem alterar render. Nenhum teste antigo foi afrouxado,excluido ou desativado.

Servidor5204PID24404 confirmado vivo e paginaHTTP200. Arquivo acessorio das22capturas correntes eJSONs: `D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/previa-correcoes-jogo-20261019/`. Portao valida a entrega da previa,nao os aceites de arte final reprovados. Nenhum arquivo protegido alterado no diff:src/sim,assets/manifest.json,test-results.json,AGENTS.md,.claude. Sem completo/longo,main,rebase,merge oupush.


## 2026-10-19 — Pedreira original; ouro e ferro aprovados visualmente

O operador aprovou ouro e ferro desta previa. Seus PNGs, posicoes e regras foram preservados. Homologacao visual dessas composicoes; nao afirma integracao na main nem conclusao dos minerais externos.

Removidos somente os overrides do predio da Pedreira: completo, madeira, ancoras e icone voltaram aos registros normais. Candidata rejeitada preservada como arquivo/proveniencia; lajedo e recurso de pedra mantidos. Aceite anterior ao codigo em 3d7c5dc7. Teste afirma identidade dos registros, caminhos e ancoras exatos e ausencia de override experimental.

Canavial: nesta previa mudaram apenas quatro texturas de chao campoCana, terra castanha com sulcos. Plantas, estagios e predio nao mudaram neste lote. Comparacao test-output/canavial-antes-depois.html, regeneravel por node tools/prever-correcoes-pintadas.mjs. Costura 15.234375 > 15 continua pendente, sem relaxamento do aceite.

Verificado nesta revisao: 6 testes especificos e 41 guardas de manifesto/carregamento passaram. Shot saiu 0: 22 capturas, 81 afirmacoes, zero falhas e zero erros de console. Confere chave original da Pedreira, ausencia de registro alternativo e SHA256 do PNG normal carregado. Aberta pelo agente screenshots/I-TELA-PREVIA-CORRECOES-PINTADAS-1-pedreira-zoom-2.png: predio original visivel. Servidor 5204 ativo. Sem geracao nova, sim, manifesto normal, main, merge ou push. Completo/longo nao rodados por ordem do operador para esta fase.

Portao final desta revisao: verify:rapido saida 0, 40 s, 6 testes relacionados; typecheck/lint/dados sem erros. Antes disso, a tipagem da fixture nova foi corrigida usando o tipo do manifesto e estreitamento por tipo predio; nenhuma assercao relaxada. Comparacao HTTP 200 na porta 5204.


## 2026-10-19 — I-TELA-CANAVIAL-TERRA-ROXA (chao do milho escurecido)

Pedido do operador: candidata de terra do canavial reprovada. Aceite b25dd355 antes do codigo. Quatro URLs do campoArado pintado reaproveitadas por identidade para campoCana; tint0xb08380 em data/previa-correcoes-pintadas.json aplicado apenas aos tiles da cana na previa ativa com todas as fontes iguais. Sem fontes completas, sem tint/sem alias. Milho fica branco integral. Nenhum pixel/PNG gerado ou alterado; sulcos exatos do milho. Candidata antiga preservada mas nao carregada pelo canavial. Debug publica indice/tint do tile real. Comparacao em http://localhost:5204/test-output/canavial-antes-depois.html atualizada.

32 testes dirigidos/4arquivos passaram. Revisao independente revisao_terra_roxa APTO para avaliacao experimental: abriu canavial0.5/1/2, confirmou solo marrom-avermelhado e milho original. Principal abriu captura4zoom2. Revisao identificou encoding do launcher, corrigido emUTF8; guardas reforcadas para exigir milho presente antes de avaliar tint branco. Roteiro final e portao rapido registrados apos conclusao. Sem sim/main/merge/push/unidades novas/completo/longo.

Fechamento do canavial: shot0/22capturas/85afirmacoes/0falhas/0console; rapido0/56s/9testesrelacionados,tipos/lint/dados0. URLcomparacaoHTTP200.
