/**
 * J-TELA-SALA-POR-LINK — o cliente da sala, sem DOM: segura o que o servidor disse (a sala, o erro, o inicio, o fim) e
 * traduz os gestos da tela em mensagens. A tela (`ui/saguao.ts`) so le `situacao()` e chama os metodos; o teste
 * (`tests/J-TELA-SALA-POR-LINK.test.ts`) liga um canal de mentira. O `token` da sala fica numa gaveta injetada
 * (`localStorage['sala:<codigo>']` no navegador), para recuperar a vaga no saguao.
 */
import type { Canal } from './transporte-ws';
import type { DaSalaParaCliente, MensagemDoServidor, TipoDeVaga } from './protocolo-da-sala';

type Sala = Extract<DaSalaParaCliente, { t: 'sala' }>;
type Inicio = Extract<DaSalaParaCliente, { t: 'inicio' }>;
type Erro = Extract<DaSalaParaCliente, { t: 'erro' }>;
type Fim = Extract<DaSalaParaCliente, { t: 'fim' }>;
type Retomar = Extract<DaSalaParaCliente, { t: 'retomar' }>;
type Caiu = Extract<DaSalaParaCliente, { t: 'caiu' }>;

/** Onde o token fica: o `localStorage`, ou um mapa nos testes. */
export interface GavetaDeTokens {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
  removeItem(chave: string): void;
}

export interface SituacaoDaSala {
  /** `conectando` ate o socket abrir; `saguao` com a sala na mao; `partida` depois do `inicio`; `sem-sala` se o link nao existe. */
  readonly fase: 'conectando' | 'sem-conexao' | 'fora-da-sala' | 'saguao' | 'partida' | 'sem-sala';
  readonly sala: Sala | null;
  readonly erro: Erro | null;
  readonly inicio: Inicio | null;
  /** J-SAVE-VOLTAR-PARA-A-PARTIDA: o save e os turnos de quem volta no meio da partida (no lugar do `inicio`). */
  readonly retomada: Retomar | null;
  readonly fim: Fim | null;
  /** Quem caiu na partida (a tela diz "<nome> caiu"). */
  readonly caiu: Caiu | null;
}

export interface ClienteDeSala {
  situacao(): SituacaoDaSala;
  aoMudar(fn: (s: SituacaoDaSala) => void): void;
  /** O socket abriu: libera os gestos. */
  aberto(): void;
  criar(nome: string): void;
  entrar(codigo: string, nome: string): void;
  vaga(indice: number, tipo: TipoDeVaga): void;
  mapa(id: string): void;
  /** So o dono, antes do inicio: o time da vaga (0 = A, 1 = B) ou `null` = cada um por si. */
  time(indice: number, time: number | null): void;
  /** R3 — so o dono, antes do inicio: a nevoa do time dividida (`true`) ou separada (`false`). */
  nevoa(compartilhada: boolean): void;
  /** So o dono, antes do inicio: 1x, 2x ou 3x para todos. */
  velocidade(valor: number): void;
  faccao(id: string): void;
  pronto(sim: boolean): void;
  iniciar(): void;
  sair(): void;
  /** Por que o dono ainda nao pode comecar, ou `null` se pode (a tela desabilita o "Comecar" com este motivo). */
  motivoDeNaoComecar(): string | null;
}

export function criarClienteDeSala(canal: Canal, gaveta: GavetaDeTokens | null): ClienteDeSala {
  let s: SituacaoDaSala = { fase: 'conectando', sala: null, erro: null, inicio: null, retomada: null, fim: null, caiu: null };
  const ouvintes: Array<(s: SituacaoDaSala) => void> = [];
  const mudar = (parcial: Partial<SituacaoDaSala>): void => {
    s = { ...s, ...parcial };
    for (const fn of ouvintes) fn(s);
  };
  const chave = (codigo: string): string => `sala:${codigo}`;
  const lerToken = (codigo: string): string | undefined => {
    try {
      return gaveta?.getItem(chave(codigo)) ?? undefined;
    } catch {
      return undefined;
    }
  };
  const guardarToken = (codigo: string, token: string): void => {
    try {
      gaveta?.setItem(chave(codigo), token);
    } catch {
      // sem gaveta (janela privada): so se perde a recuperacao da vaga
    }
  };

  canal.ouvir((m: MensagemDoServidor) => {
    switch (m.t) {
      case 'sala':
        guardarToken(m.codigo, m.token);
        mudar({ fase: 'saguao', sala: m, erro: null });
        break;
      case 'inicio':
        mudar({ fase: 'partida', inicio: m, erro: null });
        break;
      case 'retomar':
        mudar({ fase: 'partida', retomada: m, erro: null });
        break;
      case 'caiu':
        mudar({ caiu: m });
        break;
      case 'voltou':
        if (s.caiu?.lado === m.lado) mudar({ caiu: null });
        break;
      case 'fim':
        mudar({ fim: m });
        break;
      case 'erro':
        // o link de uma sala que nao existe mais (ou que o dono fechou): a tela propria
        mudar(m.codigo === 'sala-inexistente' ? { fase: 'sem-sala', sala: null, erro: m } : { erro: m });
        break;
      default:
        break;
    }
  });
  canal.aoFechar(() => {
    if (s.fase !== 'partida' && s.fase !== 'sem-sala') mudar({ fase: 'sem-conexao' });
  });

  const dono = (): boolean => s.sala !== null && s.sala.voceE === s.sala.dono;
  return {
    situacao: () => s,
    aoMudar: (fn) => {
      ouvintes.push(fn);
    },
    aberto: () => {
      if (s.fase === 'conectando') mudar({ fase: 'fora-da-sala' });
    },
    criar: (nome) => canal.enviar({ t: 'criar', nome }),
    entrar: (codigo, nome) => {
      const token = lerToken(codigo);
      canal.enviar({ t: 'entrar', codigo, nome, ...(token === undefined ? {} : { token }) });
    },
    vaga: (indice, tipo) => canal.enviar({ t: 'vaga', indice, tipo }),
    mapa: (id) => canal.enviar({ t: 'mapa', id }),
    time: (indice, time) => canal.enviar({ t: 'time', indice, time }),
    nevoa: (compartilhada) => canal.enviar({ t: 'nevoa', compartilhada }),
    velocidade: (valor) => canal.enviar({ t: 'velocidade', valor }),
    faccao: (id) => canal.enviar({ t: 'faccao', id }),
    pronto: (sim) => canal.enviar({ t: 'pronto', sim }),
    iniciar: () => canal.enviar({ t: 'iniciar' }),
    sair: () => {
      canal.enviar({ t: 'sair' });
      if (s.sala !== null) {
        try {
          gaveta?.removeItem(chave(s.sala.codigo));
        } catch {
          // idem
        }
      }
      mudar({ fase: 'fora-da-sala', sala: null, erro: null });
    },
    motivoDeNaoComecar: () => {
      const sala = s.sala;
      if (sala === null || !dono()) return null;
      const lados = sala.vagas.filter((v) => v.tipo.startsWith('ia-') || (v.tipo === 'aberta' && v.nome !== undefined)).length;
      if (lados < 2) return `falta ${2 - lados} jogador entrar`;
      const faltam = sala.vagas.filter((v) => v.tipo === 'aberta' && v.nome !== undefined && !v.pronto).length;
      return faltam > 0 ? `falta ${faltam} jogador ficar pronto` : null;
    },
  };
}
