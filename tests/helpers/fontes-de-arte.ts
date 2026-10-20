import { existsSync } from 'node:fs';
import { it } from 'vitest';

/**
 * As fontes PNG de geracao (`assets/base/**`) ficam na branch de arte e nao entram na main: o jogo
 * carrega so `assets/sprites/`. Os testes que auditam a proveniencia lendo essas fontes rodam onde elas
 * existem (a branch de arte) e nao rodam na main. Os que medem o derivado que o jogo carrega seguem normais.
 */
export const FONTES_DE_ARTE_PRESENTES = existsSync('assets/base/units/pintados-bases/stonemason/original.png');
export const itFontes = it.runIf(FONTES_DE_ARTE_PRESENTES);
