/**
 * J-ENTREGA-SERVIDOR-DE-SALA — as regras do saguao, em funcoes PURAS (sem socket, sem relogio, sem sorteio proprio):
 * quem sorteia (codigo, token, semente) e o chamador. O servidor (`principal.ts`) so liga isto aos sockets, e o
 * teste (`tests/J-ENTREGA-SERVIDOR-DE-SALA.test.ts`) cobre por tabela.
 *
 * O lado de cada jogador e o INDICE da vaga dele: a vaga 0 e a do dono, a 1 e a do convidado, e assim por diante.
 */
import type {
  CodigoDeErro, DaSalaParaCliente, DaSalaParaServidor, LadoNoInicio, TipoDeVaga, VagaNaSala,
} from '../../src/rede/protocolo-da-sala';
import { NIVEL_DA_VAGA } from '../../src/rede/protocolo-da-sala';
import { gameData } from '../../src/sim/data';
import { MAPAS_DE_SALA } from '../../src/sim/mapas-de-sala';

export const ALFABETO_DO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const TAMANHO_DO_CODIGO = 4;
export const FACCAO_PADRAO = 'sertao';
export const TAMANHO_MAX_DO_NOME = 24;

/**
 * Os mapas de sala e quantas vagas cada um tem: o sertao (`sim/cenario.ts: ID_DO_MAPA_EM_REDE`) tem dois lados; os de
 * `data/salas/` declaram `maxJogadores` (J-TERRENO-MAPAS-PARA-QUATRO, R2).
 */
export const VAGAS_DO_MAPA: Readonly<Record<string, number>> = {
  'sertao-128': 2,
  ...Object.fromEntries(MAPAS_DE_SALA.map((m) => [m.id, m.maxJogadores])),
};
export const MAPA_PADRAO = 'sertao-128';

export interface VagaDaSala {
  readonly indice: number;
  readonly tipo: TipoDeVaga;
  /** J-COMBATE-TIMES-E-QUATRO-LADOS (R5): 0 = time A, 1 = time B, `null` = cada um por si. */
  readonly time?: number | null;
  readonly nome?: string;
  readonly faccao?: string;
  readonly pronto: boolean;
  readonly conectado: boolean;
  /** Presente so na vaga ocupada por um humano. Nunca sai do servidor para outro jogador. */
  readonly token?: string;
}

export interface Sala {
  readonly codigo: string;
  /** O indice da vaga do dono. */
  readonly dono: number;
  readonly mapa: string;
  /** 1x, 2x ou 3x (`time.json: velocidadeDeJogo.opcoes`); o dono escolhe no saguao. */
  readonly velocidade: number;
  /** R3: a nevoa do time e dividida (o padrao); o dono pode desligar no saguao. */
  readonly nevoaCompartilhada: boolean;
  readonly vagas: readonly VagaDaSala[];
  readonly comecou: boolean;
}

export interface ErroDaSala {
  readonly codigo: CodigoDeErro;
  readonly texto: string;
}

export type RespostaDoSaguao =
  | { readonly ok: true; readonly sala: Sala; readonly iniciou?: true; readonly encerrada?: true }
  | { readonly ok: false; readonly erro: ErroDaSala };

const erro = (codigo: CodigoDeErro, texto: string): { ok: false; erro: ErroDaSala } => ({ ok: false, erro: { codigo, texto } });

/** A vaga e de um humano (alguem entrou nela, ou e a do dono). */
const ocupadaPorHumano = (v: VagaDaSala): boolean => v.token !== undefined;
const eIa = (v: VagaDaSala): boolean => v.tipo.startsWith('ia-');

export function nomeValido(nome: unknown): nome is string {
  return typeof nome === 'string' && nome.trim().length >= 1 && nome.trim().length <= TAMANHO_MAX_DO_NOME;
}

/** Um codigo de TAMANHO_DO_CODIGO letras do alfabeto que nao esta em `vivos`. `sorteio(n)` devolve um inteiro em [0, n). */
export function gerarCodigo(sorteio: (n: number) => number, vivos: ReadonlySet<string>): string {
  for (;;) {
    let codigo = '';
    for (let i = 0; i < TAMANHO_DO_CODIGO; i += 1) codigo += ALFABETO_DO_CODIGO[sorteio(ALFABETO_DO_CODIGO.length)];
    if (!vivos.has(codigo)) return codigo;
  }
}

export function criarSala(codigo: string, nomeDoDono: string, tokenDoDono: string, mapa: string = MAPA_PADRAO): Sala {
  const n = VAGAS_DO_MAPA[mapa];
  if (n === undefined) throw new Error(`criarSala: mapa '${mapa}' desconhecido`);
  const vagas: VagaDaSala[] = Array.from({ length: n }, (_, indice): VagaDaSala => (
    indice === 0
      ? { indice, tipo: 'aberta', nome: nomeDoDono.trim(), faccao: FACCAO_PADRAO, pronto: false, conectado: true, token: tokenDoDono }
      : { indice, tipo: 'aberta', pronto: false, conectado: false }
  ));
  return { codigo, dono: 0, mapa, velocidade: gameData.tempo.velocidadeDeJogo.padrao, nevoaCompartilhada: true, vagas, comecou: false };
}

function trocarVaga(sala: Sala, indice: number, vaga: VagaDaSala): Sala {
  return { ...sala, vagas: sala.vagas.map((v) => (v.indice === indice ? vaga : v)) };
}

/** Um jogador abre o link: ocupa a primeira vaga aberta, ou volta para a que o `token` dele ja ocupa. */
export function entrar(
  sala: Sala, nome: string, token: string | undefined, gerarToken: () => string,
): { readonly ok: true; readonly sala: Sala; readonly indice: number; readonly token: string } | { readonly ok: false; readonly erro: ErroDaSala } {
  if (!nomeValido(nome)) return erro('mensagem-invalida', 'o nome precisa ter de 1 a 24 caracteres');
  // com o token de uma vaga, volta para ela (no saguao ou, J-SAVE-VOLTAR-PARA-A-PARTIDA, no meio da partida)
  if (token !== undefined) {
    const sua = sala.vagas.find((v) => v.token === token);
    if (sua !== undefined) {
      return { ok: true, sala: trocarVaga(sala, sua.indice, { ...sua, conectado: true }), indice: sua.indice, token };
    }
  }
  if (sala.comecou) return erro('ja-comecou', 'a partida desta sala ja comecou');
  const livre = sala.vagas.find((v) => v.tipo === 'aberta' && !ocupadaPorHumano(v));
  if (livre === undefined) return erro('sala-cheia', 'a sala esta cheia');
  const novo = gerarToken();
  return {
    ok: true,
    sala: trocarVaga(sala, livre.indice, { ...livre, nome: nome.trim(), faccao: FACCAO_PADRAO, pronto: false, conectado: true, token: novo }),
    indice: livre.indice,
    token: novo,
  };
}

/** Marca a vaga como desconectada (o socket fechou). A vaga e o token ficam: o M5 deixa voltar. */
export function desconectar(sala: Sala, indice: number): Sala {
  const v = sala.vagas[indice];
  return v === undefined ? sala : trocarVaga(sala, indice, { ...v, conectado: false });
}

/** O `time` de uma vaga no `inicio`: so aparece quando ha time (0 ou 1); cada um por si fica sem o campo. */
const timeDoLado = (v: VagaDaSala): { time?: number } => (v.time === undefined || v.time === null ? {} : { time: v.time });

/** Os lados da partida: toda vaga de IA e toda vaga ocupada por humano. Vaga aberta vazia e vaga fechada nao sao lado. */
export function ladosDoInicio(sala: Sala): LadoNoInicio[] {
  const lados: LadoNoInicio[] = [];
  for (const v of sala.vagas) {
    if (eIa(v)) {
      lados.push({ lado: v.indice, ...timeDoLado(v), tipo: 'ia', dificuldade: NIVEL_DA_VAGA[v.tipo] ?? 'normal', nome: v.nome ?? 'IA', faccao: v.faccao ?? FACCAO_PADRAO });
    } else if (ocupadaPorHumano(v)) {
      lados.push({ lado: v.indice, ...timeDoLado(v), tipo: 'humano', nome: v.nome ?? '', faccao: v.faccao ?? FACCAO_PADRAO });
    }
  }
  return lados;
}

/** Pode o dono iniciar? A vaga de IA conta como pronta; vaga aberta vazia nao conta como lado. */
export function podeIniciar(sala: Sala): { readonly ok: true } | { readonly ok: false; readonly motivo: string } {
  if (sala.comecou) return { ok: false, motivo: 'a partida ja comecou' };
  const lados = ladosDoInicio(sala).length;
  if (lados < 2) return { ok: false, motivo: `falta ${2 - lados} jogador entrar` };
  const faltam = sala.vagas.filter((v) => ocupadaPorHumano(v) && !v.pronto).length;
  if (faltam > 0) return { ok: false, motivo: `falta ${faltam} jogador ficar pronto` };
  return { ok: true };
}

/** As mensagens do saguao (as de lockstep nao passam aqui). `indice` e a vaga da CONEXAO que mandou. */
export function aplicarMensagemDoSaguao(
  sala: Sala, indice: number, msg: Exclude<DaSalaParaServidor, { t: 'criar' } | { t: 'entrar' } | { t: 'pausar' } | { t: 'despausar' }>,
): RespostaDoSaguao {
  if (sala.comecou && msg.t !== 'sair') return erro('ja-comecou', 'a partida desta sala ja comecou');
  const eu = sala.vagas[indice];
  if (eu === undefined || !ocupadaPorHumano(eu)) return erro('mensagem-invalida', 'voce nao esta nesta sala');
  const souDono = indice === sala.dono;
  switch (msg.t) {
    case 'vaga': {
      if (!souDono) return erro('nao-e-o-dono', 'so o dono muda as vagas');
      const alvo = sala.vagas[msg.indice];
      if (alvo === undefined || msg.indice === sala.dono || ocupadaPorHumano(alvo)) return erro('mensagem-invalida', 'essa vaga nao pode mudar');
      const ia = msg.tipo.startsWith('ia-');
      return {
        ok: true,
        sala: trocarVaga(sala, msg.indice, {
          indice: msg.indice, tipo: msg.tipo, pronto: ia, conectado: false, ...(alvo.time === undefined ? {} : { time: alvo.time }),
          ...(ia ? { nome: 'IA', faccao: FACCAO_PADRAO } : {}),
        }),
      };
    }
    case 'mapa': {
      if (!souDono) return erro('nao-e-o-dono', 'so o dono troca o mapa');
      const n = VAGAS_DO_MAPA[msg.id];
      if (n === undefined) return erro('mensagem-invalida', 'mapa desconhecido');
      if (msg.id === sala.mapa) return { ok: true, sala };
      // o mapa so cabe se nenhuma vaga ocupada (gente ou IA) ficar de fora dele; o dono arruma as vagas antes
      if (sala.vagas.slice(n).some((v) => ocupadaPorHumano(v) || eIa(v))) return erro('mensagem-invalida', 'o mapa novo tem menos vagas que jogadores e IA');
      const vagas = Array.from({ length: n }, (_, i): VagaDaSala => sala.vagas[i] ?? { indice: i, tipo: 'aberta', pronto: false, conectado: false });
      return { ok: true, sala: { ...sala, mapa: msg.id, vagas } };
    }
    case 'velocidade':
      if (!souDono) return erro('nao-e-o-dono', 'so o dono escolhe a velocidade');
      if (!gameData.tempo.velocidadeDeJogo.opcoes.includes(msg.valor)) return erro('mensagem-invalida', 'velocidade invalida');
      return { ok: true, sala: { ...sala, velocidade: msg.valor } };
    case 'nevoa':
      if (!souDono) return erro('nao-e-o-dono', 'so o dono escolhe a nevoa');
      return { ok: true, sala: { ...sala, nevoaCompartilhada: msg.compartilhada } };
    case 'time': {
      if (!souDono) return erro('nao-e-o-dono', 'so o dono escolhe os times');
      const alvo = sala.vagas[msg.indice];
      if (alvo === undefined) return erro('mensagem-invalida', 'essa vaga nao existe');
      return { ok: true, sala: trocarVaga(sala, msg.indice, { ...alvo, time: msg.time }) };
    }
    case 'faccao':
      if (typeof msg.id !== 'string' || msg.id.length === 0 || msg.id.length > 32) return erro('mensagem-invalida', 'faccao invalida');
      return { ok: true, sala: trocarVaga(sala, indice, { ...eu, faccao: msg.id }) };
    case 'pronto':
      return { ok: true, sala: trocarVaga(sala, indice, { ...eu, pronto: msg.sim === true }) };
    case 'iniciar': {
      if (!souDono) return erro('nao-e-o-dono', 'so o dono inicia a partida');
      const pode = podeIniciar(sala);
      if (!pode.ok) return erro('mensagem-invalida', pode.motivo);
      return { ok: true, sala: { ...sala, comecou: true }, iniciou: true };
    }
    case 'sair':
      // o dono saindo do saguao acaba a sala; o convidado so libera a vaga dele
      if (souDono) return { ok: true, sala, encerrada: true };
      return { ok: true, sala: trocarVaga(sala, indice, { indice, tipo: 'aberta', pronto: false, conectado: false }) };
    default:
      return erro('mensagem-invalida', 'mensagem desconhecida');
  }
}

/** O que o jogador da vaga `indice` ve da sala (o token e so o dele). */
export function visaoDaSala(sala: Sala, indice: number): Extract<DaSalaParaCliente, { t: 'sala' }> {
  const vagas: VagaNaSala[] = sala.vagas.map((v) => ({
    indice: v.indice, tipo: v.tipo, time: v.time ?? null, pronto: v.pronto, conectado: v.conectado,
    ...(v.nome === undefined ? {} : { nome: v.nome }),
    ...(v.faccao === undefined ? {} : { faccao: v.faccao }),
  }));
  return { t: 'sala', codigo: sala.codigo, dono: sala.dono, mapa: sala.mapa, velocidade: sala.velocidade, nevoaCompartilhada: sala.nevoaCompartilhada, vagas, voceE: indice, token: sala.vagas[indice]?.token ?? '' };
}
