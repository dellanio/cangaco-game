# Visual pintado como padrão — plano de implementação

> Execução: nativa, na sessão (CLAUDE.md §11 proíbe subagent-driven). Aceite: `BUILD_PLAN.md`, item `I-TELA-VISUAL-PINTADO-PADRAO`, commit anterior ao código.

**Goal:** os visuais pintados válidos da `codex-unidades-pintadas` valem na URL normal e no build, sem `arte=pintada`.

**Architecture:** o piloto já funciona por um registro (`registrarDepuracao`) feito antes do Phaser; os consumidores ativam quando a textura existe em `depuracaoRegistrada()?.texturas`. O padrão é um **segundo conjunto, menor**, registrado sempre pela entrada; o piloto completo (`arte=pintada`) continua no dev server e, quando pedido, substitui o padrão.

**Spec:** `BUILD_PLAN.md`, item `I-TELA-VISUAL-PINTADO-PADRAO`.

## Global constraints
- `src/sim` intocado; `assets/manifest.json` byte a byte; nenhum PNG novo gerado; `assets/depuracao/**` e `assets/sprites/**` só lidos.
- Nada de `import.meta.env.DEV` no caminho do padrão (o build tem `DEV` falso).
- Nenhum teste afrouxado, pulado ou removido para passar.

## Review focus
- Partida com outro mapa que não `sertao-128`: ouro/ferro não desenham e o jogo segue igual (a camada exige `mapId`).
- Save antigo carregado: as texturas só mudam o desenho, nunca o estado.
- Textura faltando no padrão: `previaDisponivel` e `textures.exists` desligam a camada inteira em vez de quebrar.

## Tasks
1. **Aceite** (feito antes deste plano): `BUILD_PLAN.md`.
2. **`camada-pintada-padrao.ts`** — exporta `unidadesPadrao: readonly string[]`, `manifestoPadrao`, `atlasesPadrao`, `extrasPadrao` (predios, sombras, icones, texturas, SEM `urlsDasMercadorias` nem `cargaNasMaos`). Monta a partir dos módulos `*-pintado(a)-piloto` já existentes, **sem** importar `civis-pintados-piloto.ts`. Teste: aceite 1.
3. **Registro e gates de unidade** — `inicio.ts` registra o padrão sempre; o bloco DEV continua e substitui. Os pontos que testam `depuracaoDeUnidade(window.location.search)` (`unidades.ts`, `mortes-de-unidades.ts`, `WorldScene.ts` duas vezes) passam a perguntar ao registro (`unidadesNoRegistro()` em `registro-de-depuracao.ts`). Teste: aceite 2 e 5.
4. **Minerais externos sem aviso** — `CamadaDaPreviaCorrecoes` ganha opções `{regioes, comAviso}`; `previa-correcoes-pintadas.ts` filtra `objects` e `regions` por região, com padrão = todas (testes atuais intactos). `WorldScene` cria duas instâncias: `mineraisExternos` (`['ouro','ferro']`, sem aviso, ligada na URL normal) e `previaCorrecoes` (`['lajedo','principal']`, com aviso, só dev). Teste: aceite 3 e 7.
5. **Terra roxa** — `WorldScene.ts` (~1956) passa `true` a `tintDoChaoNaPrevia`; o padrão inclui os alias `terreno:campoCana:*`. Teste: aceite 4.
6. **Build** — `MODULOS_DE_DEPURACAO` ganha `civis-pintados-piloto.ts`; teste do manifesto do build. Teste: aceite 6.
7. **Roteiros** — atualizar os shots que abrem a URL normal e afirmam arte antiga: `I-ARTE-CANA-JUVENIL-PINTADA`, `I-ARTE-CANA-MADURA-PINTADA`, `I-ARTE-CARVAO-NO-CHAO-PINTADO`, `I-ARTE-CHAO-ARADO-PINTADO`, `I-ARTE-JAZIDA-CARVAO-PINTADA`, `I-ARTE-MILHO-JUVENIL-PINTADO`, `I-ARTE-MILHO-MADURO-PINTADO`, `I-ARTE-MINA-FERRO-PINTADA`, `I-ARTE-OBREIRO-SPRITECOOK`, `I-ARTE-SERRA-OESTE-PINTADA`, `I-TELA-PREVIA-CORRECOES-PINTADAS`. Novo roteiro `I-TELA-VISUAL-PINTADO-PADRAO` (URL normal, três zooms, passo despausado).
8. **Fechamento** — `verify:rapido`, `npm run build`, roteiro, PROGRESS.md (verificado × hipótese; o que virou padrão; o que ficou pendente).
