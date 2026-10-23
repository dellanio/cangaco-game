# MIG-007-P-INT Implementation Plan
> Execução inline com executing-plans; verification-before-completion. Plano curto de integração; não reimplementar o FIX.
**Goal:** compor FIX allowlisted e congelar novo candidato parcial auditável.
**Architecture:** política/cache existentes importados na composição vigente; monolito estático Vite/Three, Phaser padrão preservado.
**Spec:** ../specs/MIG-007-P-INT.md
## Restrições
HEAD descendente7ade6be; sem reset/stash/clean. Produto somente performance/** e duas ligações game.ts. Nenhuma suíte/build/captura simultânea à janelaGPU; operador avisado no card t_91f2cf48.
## Foco de revisão
Cache invalidado na remoção/load/reset; contagens em atualização de sombra real; cor/estado/câmera iguais; bytes Windows preservados na área nativa; nenhum gate anterior transferido.
## Tarefas
- [ ] 1. Registrar baseline de bytes/histórico, commit da spec/plano. Importar885b51d/bbb5eae do clone do pai e aplicar patch com check, revisão focal e commit somente game.ts. Resultado esperado: diff produto exatamente allowlist; árvore limpa.
- [ ] 2. Executar sequencialmente npm run typecheck; npm run lint; npm run validate:data; npm run assets:three; npm run build; npm run build:three. Logs/exit por comando no diretório próprio40-verificacao/migracao/mig-007-p-int.
- [ ] 3. Preparar cópia nativa exclusiva com todos arquivos rastreados byte-idênticos ao clone95, dependências próprias e TMPDIR próprio; npm test integral sem alterações. Verificar bytes antes/depois e contagem>=3573/84/0.
- [ ] 4. Adaptar smokes008INT apenas paths/portas novas;48checks/reversão; adaptar focal007P para candidato integrado real e comparação ao bruto local anterior com mesmo estado/câmera/GL; probe cache/reset. Sem capturaGPU.
- [ ] 5. Auditar allowlist/invariantes, hashes individuais/mapa/bytes de ambos builds e fonte; copiar coverage anterior+delta0; congelar candidate novo uma única vez e atualizarULTIMO-BUILD. Relatório/ZIP/hash e readback dos invariantes; completar para liberar filhos existentes, não008E.
## Ledger
Ruling: produto já corrigido pelo pai; integração não cria/afrouxa testes originais. RED/GREEN focal do FIX é preservado no bruto do pai e revalidado contra build integrado.
