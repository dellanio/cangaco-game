// sonda: as copias que cada versao manda desenhar, dentro do que a camera ve
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import type { BufferGeometry, InstancedBufferGeometry, Mesh } from 'three';
import { it } from 'vitest';
import { gameData } from '../../src/sim/data';
import { step } from '../../src/sim/tick';
import { criarRecorte } from '../../src/three/sertao/recorte';
import { retanguloVisto } from '../../src/three/sertao/visao/camera';
import { abrirTela, acervoDoDisco } from './apoio';
const ATR = [['iLugar', 'iEstado', 'iTinta'], ['iDe', 'iPara', 'iClipe', 'iMescla', 'iPeso', 'iTinta']];
it('copias', () => {
  const a = acervoDoDisco(); const nomes = new Map<unknown, string>();
  for (const [g, m] of [['plantas', a.plantas], ['predios', a.predios], ['mercadorias', a.mercadorias], ['gente', a.gente]] as const) for (const [n, x] of m) x.niveis.forEach((v: BufferGeometry, k: number) => nomes.set((v.getAttribute('position') as { array: unknown }).array, `${g}/${n}@${k}`));
  const familias = [['plantas', [...a.plantas.keys()].map((n) => `plantas/${n}`)], ['casas', [...a.predios.keys()].map((n) => `predios/${n}`).concat([...a.mercadorias.keys()].map((n) => `mercadorias/${n}`))], ['gente', [...a.gente.keys()].map((n) => `gente/${n}`)], ['cargas', [...a.mercadorias.keys()].map((n) => `costas/${n}`)]] as const;
  const saida: Record<string, Record<string, [number, string]>> = {};
  let s = criarRecorte(1); const passos = [s]; for (let i = 0; i < 120; i += 1) { s = step(s, [], gameData); passos.push(s); }
  for (const px of [80, 44, 22]) {
    const t = abrirTela(0, 36.5, 36.5, px); for (const p of passos.slice(-3)) { t.passo(p); t.quadro(); }
    const r = retanguloVisto({ x: 36.5, z: 36.5, pxPorCelula: px, inclinacao: 52, largura: 1920, altura: 1080 });
    const dentro = (x: number, z: number): boolean => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
    const linhas = new Map<string, string[]>();
    const anotar = (nome: string, n: number[], gente: boolean): void => {
      if (gente ? !dentro(n[4]!, n[5]!) : !dentro(n[0]!, n[2]!)) return;
      const l = linhas.get(nome) ?? []; l.push(n.map((x) => x.toFixed(4)).join(',')); linhas.set(nome, l);
    };
    let familia = 0;
    t.cena.traverse((o) => {
      const m = o as Mesh; if (!m.isMesh || !m.visible && m.userData['copias'] === undefined) return;
      const u = m.userData['copias'] as { dados: Float32Array[]; quantas: Int32Array; passo: number } | undefined;
      if (u !== undefined) {
        const [, lista] = familias[familia]!; familia += 1; const lote = m.userData['lote'] as { nivelDe(i: number): number };
        u.dados.forEach((d, i) => { for (let k = 0; k < u.quantas[i]!; k += 1) anotar(`${lista[i]!}@${lote.nivelDe(i)}`, [...d.subarray(k * u.passo, (k + 1) * u.passo)], u.passo === 24); });
        return;
      }
      const g = m.geometry as InstancedBufferGeometry; const qual = ATR.find((l) => l.every((n) => g.getAttribute(n) !== undefined)); if (qual === undefined) return;
      const nome = nomes.get((g.getAttribute('position') as { array: unknown }).array); if (nome === undefined) return;
      for (let k = 0; k < g.instanceCount; k += 1) anotar(qual.length === 6 ? nome.replace('mercadorias/', 'costas/') : nome, qual.flatMap((n) => [...(g.getAttribute(n).array as Float32Array).subarray(k * 4, k * 4 + 4)]), qual.length === 6);
    });
    saida[px] = Object.fromEntries([...linhas].sort(([x], [y]) => (x < y ? -1 : 1)).map(([n, l]) => [n, [l.length, n.startsWith('gente/knight') ? l.join() : createHash('sha256').update(l.sort().join('\n')).digest('hex').slice(0, 16)]]));
  }
  writeFileSync(process.env['COPIAS_SAIDA']!, JSON.stringify(saida, null, 1));
}, 120000);
