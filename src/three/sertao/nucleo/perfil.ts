// O perfil da imagem: o que sai primeiro quando a placa e fraca. So enfeite: gente, carga, ordem, perigo e golpe sao iguais
// nos dois. Preferencia de quem joga, fora do save e da simulacao.
import type { Gaveta } from '../../../arquivo-da-partida';

export type Perfil = 'alto' | 'leve';
export type EscolhaDePerfil = 'automatico' | Perfil;
export const ESCOLHAS: readonly EscolhaDePerfil[] = ['automatico', 'alto', 'leve'];
export const CHAVE_DA_IMAGEM = 'cangaco:imagem';
export const CHAVE_DO_MOVIMENTO = 'cangaco:movimento';

/** Na ordem em que se abre mao: passaro, bicho e poeira, capim, sombra, resolucao. */
export interface Enfeite {
  readonly passaros: boolean;
  /** O bicho solto e a fumaca do cenario se mexem. Sem isso o bicho fica parado no lugar. */
  readonly bichos: boolean;
  /** A poeira do passo comum e da carreira a pe; a do golpe, da investida e da casa que cai fica sempre. */
  readonly poeiraDePasso: boolean;
  /** Quanto do capim nasce, de 0 a 1. */
  readonly capim: number;
  /** Lado do mapa de sombra, em texels. */
  readonly sombra: number;
  /** O maior numero de pixels desenhados por pixel da pagina. */
  readonly densidade: number;
  /** A forca do vento na planta, na agua e na fumaca, de 0 a 1. */
  readonly vento: number;
}
export const ENFEITE: Readonly<Record<Perfil, Enfeite>> = {
  alto: { passaros: true, bichos: true, poeiraDePasso: true, capim: 1, sombra: 2048, densidade: 2, vento: 1 },
  leve: { passaros: false, bichos: false, poeiraDePasso: false, capim: 0.4, sombra: 1024, densidade: 1, vento: 1 },
};
/** Movimento reduzido: sai o que se mexe sem informar. Ordem, golpe, gente e aviso ficam como estao. */
export const comCalma = (e: Enfeite, calmo: boolean): Enfeite => (calmo ? { ...e, passaros: false, bichos: false, poeiraDePasso: false, vento: 0.25 } : e);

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

/** O que o jogador escolheu; sem escolha, o que ele pediu ao sistema. */
export function lerMovimento(gaveta: Gaveta | null, sistemaPedeCalma: boolean): boolean {
  try {
    const lido = gaveta?.getItem(CHAVE_DO_MOVIMENTO) ?? null;
    return lido === 'reduzido' ? true : lido === 'inteiro' ? false : sistemaPedeCalma;
  } catch { return sistemaPedeCalma; }
}

export interface PerfilVivo {
  readonly escolha: EscolhaDePerfil;
  readonly calmo: boolean;
  mudar(e: EscolhaDePerfil): void;
  acalmar(calmo: boolean): void;
  /** Chama ja com a escolha de agora, e depois a cada troca. */
  ouvir(f: (e: EscolhaDePerfil, calmo: boolean) => void): void;
}

export function criarPerfilVivo(gaveta: Gaveta | null, sistemaPedeCalma = false): PerfilVivo {
  let escolha = lerEscolha(gaveta);
  let calmo = lerMovimento(gaveta, sistemaPedeCalma);
  const ouvintes: ((e: EscolhaDePerfil, calmo: boolean) => void)[] = [];
  const avisar = (): void => { for (const f of ouvintes) f(escolha, calmo); };
  return {
    get escolha() { return escolha; },
    get calmo() { return calmo; },
    mudar(e) {
      escolha = e;
      try { gaveta?.setItem(CHAVE_DA_IMAGEM, e); } catch { /* sem gaveta, vale so nesta visita */ }
      avisar();
    },
    acalmar(c) {
      calmo = c;
      try { gaveta?.setItem(CHAVE_DO_MOVIMENTO, c ? 'reduzido' : 'inteiro'); } catch { /* sem gaveta, vale so nesta visita */ }
      avisar();
    },
    ouvir(f) { ouvintes.push(f); f(escolha, calmo); },
  };
}
