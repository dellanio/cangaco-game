// O perfil da imagem: o que sai primeiro quando a placa e fraca. So enfeite: gente, carga, ordem, perigo e golpe sao iguais
// nos dois. Preferencia de quem joga, fora do save e da simulacao.
import type { Gaveta } from '../../../arquivo-da-partida';

export type Perfil = 'alto' | 'leve';
export type EscolhaDePerfil = 'automatico' | Perfil;
export const ESCOLHAS: readonly EscolhaDePerfil[] = ['automatico', 'alto', 'leve'];
export const CHAVE_DA_IMAGEM = 'cangaco:imagem';

/** Na ordem em que se abre mao: passaro e poeira, capim, sombra, resolucao. */
export interface Enfeite {
  readonly passaros: boolean;
  /** A poeira do passo comum e da carreira a pe; a do golpe, da investida e da casa que cai fica sempre. */
  readonly poeiraDePasso: boolean;
  /** Quanto do capim nasce, de 0 a 1. */
  readonly capim: number;
  /** Lado do mapa de sombra, em texels. */
  readonly sombra: number;
  /** O maior numero de pixels desenhados por pixel da pagina. */
  readonly densidade: number;
}
export const ENFEITE: Readonly<Record<Perfil, Enfeite>> = {
  alto: { passaros: true, poeiraDePasso: true, capim: 1, sombra: 2048, densidade: 2 },
  leve: { passaros: false, poeiraDePasso: false, capim: 0.4, sombra: 1024, densidade: 1 },
};

/** Placa dedicada conhecida fica com o alto; a integrada, a de software e a que o navegador esconde, com o leve. */
export function perfilDaPlaca(gpu: string): Perfil {
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'leve';
  if (/geforce|quadro|\brtx\b|\bgtx\b|radeon (rx|pro)|\barc\b.*\b[ab]\d{3}|apple m\d/i.test(gpu)) return 'alto';
  return 'leve';
}

export function lerEscolha(gaveta: Gaveta | null): EscolhaDePerfil {
  try {
    const lido = gaveta?.getItem(CHAVE_DA_IMAGEM) ?? null;
    return ESCOLHAS.find((e) => e === lido) ?? 'automatico';
  } catch { return 'automatico'; }
}

export interface PerfilVivo {
  readonly escolha: EscolhaDePerfil;
  mudar(e: EscolhaDePerfil): void;
  /** Chama ja com a escolha de agora, e depois a cada troca. */
  ouvir(f: (e: EscolhaDePerfil) => void): void;
}

export function criarPerfilVivo(gaveta: Gaveta | null): PerfilVivo {
  let escolha = lerEscolha(gaveta);
  const ouvintes: ((e: EscolhaDePerfil) => void)[] = [];
  return {
    get escolha() { return escolha; },
    mudar(e) {
      escolha = e;
      try { gaveta?.setItem(CHAVE_DA_IMAGEM, e); } catch { /* sem gaveta, vale so nesta visita */ }
      for (const f of ouvintes) f(e);
    },
    ouvir(f) { ouvintes.push(f); f(escolha); },
  };
}
