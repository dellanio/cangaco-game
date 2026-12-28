// A tropa a pe se distingue pelo contorno, sem cor: cada papel contra cada outro, nos oito giros, no zoom de trabalho.
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gravarEvidencia } from '../helpers/evidence';
import { acervoDoDisco } from './apoio';
import { abrirEsqueleto } from './esqueleto';
import { diferenca, silhueta } from './silhueta';

const PAPEIS = {
  lamina: ['militia', 'axe_fighter', 'sword_fighter', 'barbarian', 'warrior'], haste: ['lance_carrier', 'pikeman', 'rebel'],
  cano: ['crossbowman'], bodoque: ['bowman'], padre: ['priest'],
} as const;
const PX = 44;
const acervo = acervoDoDisco();
const esqueleto = abrirEsqueleto(acervo.poses.pe);

describe('K-ARTE-SILHUETA-POR-ARMA', () => {
  it('dois papeis nunca tem o mesmo contorno, seja qual for o tipo e o giro', () => {
    const folhas = Object.entries(PAPEIS).flatMap(([papel, tipos]) => tipos.map((tipo) => {
      const m = acervo.gente.get(tipo)!; const clipe = acervo.poses.pe.clipes[`${m.jeito ?? 'civil'}.parado`] ?? acervo.poses.pe.clipes['civil.parado']!;
      return { papel, tipo, giros: Array.from({ length: 8 }, (_, k) => silhueta(m, esqueleto, clipe, (k * Math.PI) / 4, PX)) };
    }));
    // a folha dos contornos, para abrir: um tipo por linha, um giro por coluna
    const lado = Math.sqrt(folhas[0]!.giros[0]!.length); const largura = lado * 8;
    const prancha = new Uint8Array(largura * lado * folhas.length).fill(255);
    folhas.forEach((f, l) => { f.giros.forEach((g, k) => { g.forEach((v, i) => { if (v === 1) prancha[(l * lado + Math.floor(i / lado)) * largura + k * lado + (i % lado)] = 0; }); }); });
    writeFileSync('test-output/K-ARTE-SILHUETA-POR-ARMA.pgm', Buffer.concat([Buffer.from(`P5\n${String(largura)} ${String(lado * folhas.length)}\n255\n`), prancha]));
    const pares: Record<string, { menor: number; media: number }> = {};
    for (const [i, a] of folhas.entries()) for (const b of folhas.slice(i + 1)) {
      if (a.papel === b.papel) continue;
      const d = a.giros.map((f, k) => diferenca(f, b.giros[k]!));
      pares[`${a.tipo} x ${b.tipo}`] = { menor: Number(Math.min(...d).toFixed(3)), media: Number((d.reduce((n, v) => n + v, 0) / 8).toFixed(3)) };
    }
    gravarEvidencia('K-ARTE-SILHUETA-POR-ARMA', { px: PX, pares });
    const curtos = Object.entries(pares).filter(([, p]) => p.menor < 0.25).map(([par, p]) => `${par}: ${String(p.menor)}`);
    expect(curtos).toEqual([]);
  });
});
