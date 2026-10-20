# Carvao no chao pintado — prova de arte e runtime

Worktree D:/projetos-pessoal/cangaco-game-codex-unidades-pintadas, branch codex-unidades-pintadas. Aceite2308f353. Somente pilotoDEV arte=pintada. Sem alteracao de sim, bloqueio de construcao ou passagem.

Antes: screenshots/I-ARTE-CARVAO-NO-CHAO-PINTADO-16-controle-normal.png.
Depois: screenshots/I-ARTE-CARVAO-NO-CHAO-PINTADO-1-carvao-presente-zoom-2.png ate -12-carvao-esgotado-zoom-0.5.png. Transicoes vivas13/14/15, por avancar na mesma cena. JSON: test-output/carvao-no-chao-pintado-no-jogo.json.

Tres materiais nativos de abundancia, cada fonte1254x1254, runtime512x512/master1024x1024, alfa255. Fontes/prompts/ids/hashes e derivador em assets/base/resources/pintados/coal/; sprites em assets/sprites/resources/pintados/coal/; configuracao em data/carvao-no-chao-pintado-piloto.json; manifesto separado assets/depuracao/pintados/carvao-no-chao-manifesto.json. Cada estado usou uma de duas tentativas. Materiais nao sao pilhas; renderer compoe superficie de terra/carvao continua, borda para dentro e mistura espacial de fases. Aliases adicionais preservam normal e fallback.

Prova real: alvo98,106,9unidades/tick1500;4/tick2750;0/tick3750.28→27tiles,11componentes. Imagens reais com escala.5/depth.52; tres hashesBlob corretos. Na mesma cena,repinturas11→12→13→15;demais componentes nao mudam textura. Pausado nao repinta;passo3750→3751. Estoques/minas e unidades vistos sao os anteriores, nao foram redesenhados neste item.

Pranchas externas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/carvao-no-chao-pintado-20261019/: materiais-zoom-0.5/1/2.png e mistura-solos-zoom-0.5/1/2.png. Estas ultimas sao composicoes ARTIFICIAIS de fases mistas e buraco zero sobre tres solos/tints, nao simulacao. Nao usar as pranchas como referencias de geracao.

Validacao dirigida75/7arquivos0 e complemento10novos0;shot0/16. Revisao independente das fontes/pranchas de materiais e13primeiras capturas APTO;complemento final em revisao. Portao rapido final a conferir antes do commit. Sem merge/push,main permanece fora desta entrega.

Avaliacao visual posterior do operador: aprovar / reprovar: ____________________
Revisao complementar final: revisao_cana_juvenil_runtime abriu quatro capturas novas (transicoes13/14/15 e controle16) e tres pranchas mistas. APTO restrito mantido, sem achado bloqueante: retirada localizada, mistura sem grade interna, borda sem halo impeditivo nos tres solos/tints, normal preservado. Confirmou contadores e preservacao de componentes nao afetados. Nao reexecutou testes nem substitui avaliacao do operador. Portao rapido final em execucao, conferir saida antes de commit.
Portao final: verify:rapido saiu0,10relacionados/1arquivo,40s;typecheck/lint0,validate:data36arquivos/10fases/0erros. Capturas0/16 e revisao complementar APTO conferidos antes do commit. Objetivo integral continua incompleto;proxima frente recursos de serra/minas.
