import { anexarPerfis } from './milicia';
import { anatomiaDe } from './anatomia';
// A gente toda num lote unico, e outro para o que ela leva nas costas: a mesma conta de osso, com a peca presa nele.
import type { IUniform, MeshDepthMaterial, MeshStandardMaterial, Scene } from 'three';
import { Vector4 } from 'three';
import type { Ambiente } from '../materia/ambiente';
import type { Modelo } from '../materia/glb';
import { LoteUnico } from '../materia/lote-unico';
import { criarMaterial, criarSombra } from '../materia/material';
import { MOSTRA, PASSO_DA_GENTE, perfilDaInfantaria, trajeDe, trechosDaGente } from './material';
import { deslocamentoDaGuarda, type Corpo } from './corpo';
import type { Clipe, Poses } from './poses';

export interface PresaNoOsso { readonly osso: number; readonly escala: number }

/** A inclinação de repouso nunca entra no clipe de golpe nem no de tiro. */
export function guardaCurta(c: Pick<Corpo, 'tipo' | 'nome' | 'afundou' | 'desdeOGolpe' | 'desdeAPancada'>): number {
  return c.tipo === 'militia' && c.afundou === 0 && c.desdeOGolpe >= 7 && c.desdeAPancada >= 7 &&
    /[.](parado|andar|marchar|correr)$/.test(c.nome) ? MOSTRA.guardaCurta : 0;
}

export function vigiaNaSela(c: Pick<Corpo, 'familia' | 'nome' | 'afundou' | 'desdeOGolpe' | 'desdeAPancada'>): number {
  return c.familia === 'montado' && c.nome.endsWith('.parado') && c.afundou === 0 &&
    c.desdeOGolpe >= 7 && c.desdeAPancada >= 7 ? MOSTRA.vigia : 0;
}

export function soltandoAsRedeas(c: Pick<Corpo, 'familia' | 'nome' | 'peso0' | 'afundou'>, emRepouso: boolean): number {
  return c.familia === 'montado' && emRepouso && c.peso0 < 1 && c.afundou === 0 &&
    !c.nome.endsWith('.parado') ? MOSTRA.soltando : 0;
}

export class FamiliaDeGente {
  private readonly repousos: Set<Clipe>;
  private readonly altas: Poses['guardaAlta'];
  private readonly lote: LoteUnico;
  private readonly material: MeshStandardMaterial;
  private readonly profundidade: MeshDepthMaterial;
  private readonly indices = new Map<string, number>();

  constructor(cena: Scene, a: Ambiente, fracao: IUniform<number>, modelos: ReadonlyMap<string, Modelo>, poses: Poses, presa: PresaNoOsso | null = null) {
    this.repousos = new Set(Object.entries(poses.clipes).filter(([nome]) => nome.endsWith('.parado')).map(([, c]) => c));
    this.altas = poses.guardaAlta;
    const nomes = [...modelos.keys()];
    nomes.forEach((n, i) => { this.indices.set(n, i); });
    this.lote = new LoteUnico(nomes.map((n) => ({ niveis: modelos.get(n)!.niveis, sombra: true, sombraLeve: true })), PASSO_DA_GENTE);
    const extras: Record<string, IUniform> = { uPoses: { value: poses.textura }, uFracao: fracao, ...this.lote.uniformes };
    if (presa !== null) {
      const p = poses.pivos[presa.osso]!;
      extras['uPivoDaCarga'] = { value: new Vector4(p[0], p[1], p[2], presa.escala) };
      extras['uOssoDaCarga'] = { value: presa.osso };
    }
    const nome = presa === null ? 'gente' : 'carga';
    this.material = criarMaterial(nome, a, trechosDaGente(presa !== null), {}, extras);
    this.profundidade = criarSombra(nome, a, trechosDaGente(presa !== null), extras);
    const malha = this.lote.entrar(cena, this.material, this.profundidade);
    if (!presa) anexarPerfis(malha.geometry, modelos);
  }
  tem(nome: string): boolean { return this.indices.has(nome); }
  usar(nivel: number): void { for (let i = 0; i < this.indices.size; i += 1) this.lote.usar(i, nivel); }
  limpar(): void { this.lote.fileiras.limpar(); }
  por(nome: string, c: Corpo, posto = false): void {
    const m = this.indices.get(nome);
    if (m === undefined) return;
    const i = this.lote.fileiras.proxima(m);
    const d = this.lote.fileiras.dados[m]!;
    d[i] = c.x0 + c.dx0; d[i + 1] = c.z0 + c.dz0; d[i + 2] = c.g0; d[i + 3] = c.acaso;
    d[i + 4] = c.x1 + c.dx1; d[i + 5] = c.z1 + c.dz1; d[i + 6] = c.g1; d[i + 7] = c.tamanho;
    const atual = deslocamentoDaGuarda(c, c.clipe);
    const anterior = deslocamentoDaGuarda(c, c.outro);
    // Uma escolha por pessoa, constante nos dois lados da transição.
    const altas = (c.acaso * 37) % 1 < 0.5 ? this.altas : undefined;
    d[i + 8] = altas?.get(c.clipe) ?? c.clipe.de; d[i + 9] = c.clipe.laco ? c.clipe.quadros : -c.clipe.quadros; d[i + 10] = c.fase0 + atual; d[i + 11] = c.fase1 + atual;
    d[i + 12] = altas?.get(c.outro) ?? c.outro.de; d[i + 13] = c.outro.laco ? c.outro.quadros : -c.outro.quadros; d[i + 14] = c.outraFase0 + anterior; d[i + 15] = c.outraFase1 + anterior;
    const morador = !posto && c.jeito === 'civil' && c.afundou === 0 && c.clarao >= 0;
    const movimento = morador ? MOSTRA.morador | (c.carga ? MOSTRA.carregado : 0) : 0;
    const espera = !posto && c.familia === 'pe' && c.nome.endsWith('.parado') ? MOSTRA.espera : 0;
    const saida = !posto && c.familia === 'pe' && !espera && c.peso0 < 1 && this.repousos.has(c.outro) ? MOSTRA.saindo : 0;
    // Bits 0–9 são ações e traje. Montarias e postos mantêm a escala original.
    const corpo = c.familia === 'montado' ? MOSTRA.naSela : !posto ? 1024 | (anatomiaDe(c.acaso) << 11) : 0;
    d[i + 16] = c.peso0; d[i + 17] = c.peso1; d[i + 18] = c.mostra | corpo | trajeDe(c.id) | espera | saida | movimento | (posto ? MOSTRA.posto : guardaCurta(c) | vigiaNaSela(c) | soltandoAsRedeas(c, this.repousos.has(c.outro))) | perfilDaInfantaria(c.jeito, c.familia === 'montado'); d[i + 19] = c.afundou;
    d[i + 20] = c.r; d[i + 21] = c.g; d[i + 22] = c.b; d[i + 23] = c.clarao;
  }
  enviar(): void { this.lote.enviar(); }
  get quantos(): number { return this.lote.fileiras.total; }
  get fatias(): LoteUnico['fatias'] { return this.lote.fatias; }
  descartar(): void { this.lote.descartar(); this.material.dispose(); this.profundidade.dispose(); }
}
