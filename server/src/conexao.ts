/**
 * J-ENTREGA-SERVIDOR-DE-SALA — a borda de cada conexao: validar a mensagem que chegou (tamanho, JSON, `v`, forma),
 * limitar a taxa e contar os erros seguidos. Funcoes puras (o relogio entra por argumento), testadas sem socket.
 * O `lado` que o cliente escrever dentro de um comando nunca e lido: quem carimba e a mesa de turnos, pela vaga da conexao.
 */
import type { MensagemDoCliente } from '../../src/rede/protocolo-da-sala';
import { VERSAO_DO_PROTOCOLO } from '../../src/rede/protocolo-da-sala';
import { TIPOS_DE_COMANDO } from '../../src/sim/commands';

export type LeituraDaMensagem =
  | { readonly ok: true; readonly msg: MensagemDoCliente }
  | { readonly ok: false; readonly codigo: 'mensagem-invalida' | 'versao'; readonly texto: string };

const invalida = (texto: string): LeituraDaMensagem => ({ ok: false, codigo: 'mensagem-invalida', texto });

const TIPOS_DE_VAGA = new Set(['aberta', 'ia-facil', 'ia-medio', 'ia-dificil', 'fechada']);
const eObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const eTextoCurto = (x: unknown, max: number): x is string => typeof x === 'string' && x.length >= 1 && x.length <= max;
const eTickValido = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= 100_000_000;

/** Le o texto de um frame: tamanho, JSON, versao e a forma de cada tipo. Nunca lanca. */
export function lerMensagem(texto: string, mensagemMaxBytes: number): LeituraDaMensagem {
  if (Buffer.byteLength(texto, 'utf8') > mensagemMaxBytes) return invalida('mensagem grande demais');
  let cru: unknown;
  try {
    cru = JSON.parse(texto);
  } catch {
    return invalida('nao e JSON');
  }
  if (!eObjeto(cru) || typeof cru['t'] !== 'string') return invalida('formato invalido');
  if (cru['v'] !== VERSAO_DO_PROTOCOLO) return { ok: false, codigo: 'versao', texto: `o servidor fala a versao ${VERSAO_DO_PROTOCOLO}` };
  switch (cru['t']) {
    case 'criar':
      return eTextoCurto(cru['nome'], 64) ? { ok: true, msg: { t: 'criar', nome: cru['nome'] } } : invalida('nome invalido');
    case 'entrar': {
      if (!eTextoCurto(cru['codigo'], 16) || !eTextoCurto(cru['nome'], 64)) return invalida('entrar invalido');
      if (cru['token'] !== undefined && !eTextoCurto(cru['token'], 128)) return invalida('token invalido');
      return {
        ok: true,
        msg: { t: 'entrar', codigo: cru['codigo'].toUpperCase(), nome: cru['nome'], ...(cru['token'] === undefined ? {} : { token: cru['token'] as string }) },
      };
    }
    case 'vaga':
      if (!Number.isInteger(cru['indice']) || typeof cru['tipo'] !== 'string' || !TIPOS_DE_VAGA.has(cru['tipo'])) return invalida('vaga invalida');
      return { ok: true, msg: { t: 'vaga', indice: cru['indice'] as number, tipo: cru['tipo'] as 'aberta' } };
    case 'mapa':
      return eTextoCurto(cru['id'], 64) ? { ok: true, msg: { t: 'mapa', id: cru['id'] } } : invalida('mapa invalido');
    case 'nevoa':
      return typeof cru['compartilhada'] === 'boolean' ? { ok: true, msg: { t: 'nevoa', compartilhada: cru['compartilhada'] } } : invalida('nevoa invalida');
    case 'time':
      return Number.isInteger(cru['indice']) && (cru['time'] === null || cru['time'] === 0 || cru['time'] === 1)
        ? { ok: true, msg: { t: 'time', indice: cru['indice'] as number, time: cru['time'] } } : invalida('time invalido');
    case 'faccao':
      return eTextoCurto(cru['id'], 32) ? { ok: true, msg: { t: 'faccao', id: cru['id'] } } : invalida('faccao invalida');
    case 'pronto':
      return typeof cru['sim'] === 'boolean' ? { ok: true, msg: { t: 'pronto', sim: cru['sim'] } } : invalida('pronto invalido');
    case 'iniciar':
      return { ok: true, msg: { t: 'iniciar' } };
    case 'velocidade':
      return typeof cru['valor'] === 'number' && Number.isInteger(cru['valor']) ? { ok: true, msg: { t: 'velocidade', valor: cru['valor'] } } : invalida('velocidade invalida');
    case 'pausar':
      return { ok: true, msg: { t: 'pausar' } };
    case 'despausar':
      return { ok: true, msg: { t: 'despausar' } };
    case 'sair':
      return { ok: true, msg: { t: 'sair' } };
    case 'pacote': {
      const comandos = cru['comandos'];
      if (!eTickValido(cru['tick']) || !Array.isArray(comandos) || comandos.length > 256) return invalida('pacote invalido');
      // cada comando precisa ser um objeto com `type`; o `lado` que vier dentro e DESCARTADO aqui
      const limpos: Array<Record<string, unknown> & { type: string }> = [];
      for (const c of comandos) {
        if (!eObjeto(c) || typeof c['type'] !== 'string' || !TIPOS_DE_COMANDO.has(c['type'])) return invalida('comando invalido');
        const { lado: _lado, ...semLado } = c;
        limpos.push(semLado as Record<string, unknown> & { type: string });
      }
      return { ok: true, msg: { t: 'pacote', tick: cru['tick'], comandos: limpos as unknown as never } };
    }
    case 'hash':
      return eTickValido(cru['tick']) && eTextoCurto(cru['hash'], 64) ? { ok: true, msg: { t: 'hash', tick: cru['tick'], hash: cru['hash'] } } : invalida('hash invalido');
    default:
      return invalida('tipo desconhecido');
  }
}

/** A janela de taxa de UMA conexao: no maximo `max` mensagens por janela de 1 s. Pura: devolve a janela nova. */
export interface JanelaDeTaxa {
  readonly inicioMs: number;
  readonly contagem: number;
}

export function contarMensagem(janela: JanelaDeTaxa, agoraMs: number, max: number): { readonly janela: JanelaDeTaxa; readonly passou: boolean } {
  const nova: JanelaDeTaxa = agoraMs - janela.inicioMs >= 1000 ? { inicioMs: agoraMs, contagem: 1 } : { inicioMs: janela.inicioMs, contagem: janela.contagem + 1 };
  return { janela: nova, passou: nova.contagem <= max };
}

/** Quantos erros `mensagem-invalida` seguidos fecham a conexao. */
export const ERROS_SEGUIDOS_QUE_FECHAM = 3;

/** Conta os erros seguidos: uma mensagem boa zera, uma ruim soma. `fecha` quando chega a ERROS_SEGUIDOS_QUE_FECHAM. */
export function contarErro(seguidos: number, deuErro: boolean): { readonly seguidos: number; readonly fecha: boolean } {
  const n = deuErro ? seguidos + 1 : 0;
  return { seguidos: n, fecha: n >= ERROS_SEGUIDOS_QUE_FECHAM };
}
