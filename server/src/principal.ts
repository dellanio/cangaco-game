/**
 * J-ENTREGA-SERVIDOR-DE-SALA — o servidor: HTTP so para `/saude`, WebSocket em `/ws`. Liga os sockets as regras puras
 * (`salas.ts`, `conexao.ts`) e a mesa de turnos do M3 (`src/rede/mesa-de-turnos.ts`, sem copia). O servidor NAO e a
 * sim: nao roda partida (o juiz e o M5); so sorteia, retransmite turnos e conta a queda. Aqui pode usar `crypto`.
 *
 * `criarServidor` e exportado para o teste subir o servidor numa porta livre; o `iniciar()` do fim do arquivo e o
 * que `node server/dist/principal.js` roda.
 */
import { randomBytes, randomInt } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { WebSocketServer } from 'ws';
import type { WebSocket } from 'ws';
import multiplayer from '../../data/multiplayer.json';
import type { DaSalaParaCliente, MensagemDoServidor, ResultadoPorLado } from '../../src/rede/protocolo-da-sala';
import { VERSAO_DO_PROTOCOLO } from '../../src/rede/protocolo-da-sala';
import { criarMesaDeTurnos } from '../../src/rede/mesa-de-turnos';
import type { MesaDeTurnos } from '../../src/rede/mesa-de-turnos';
import { contarErro, contarMensagem, lerMensagem } from './conexao';
import type { JanelaDeTaxa } from './conexao';
import {
  aplicarMensagemDoSaguao, criarSala, desconectar, entrar, gerarCodigo, ladosDoInicio, visaoDaSala,
} from './salas';
import type { Sala } from './salas';

export interface LimitesDoServidor {
  readonly salaOciosaMinutos: number;
  readonly salaDepoisDoFimMinutos: number;
  readonly mensagemMaxBytes: number;
  readonly mensagensPorSegundoMax: number;
  readonly quedaToleradaSegundos: number;
  readonly atrasoTicks: number;
  readonly hashACadaTicks: number;
}

export interface OpcoesDoServidor {
  /** 0 = uma porta livre (o teste). */
  readonly porta: number;
  /** Sobrescreve campos de `data/multiplayer.json` (o teste reduz o tempo da queda). */
  readonly limites?: Partial<LimitesDoServidor>;
  readonly agora?: () => number;
}

export interface ServidorEmExecucao {
  readonly porta: number;
  /** Quantas salas vivas (o teste confere a limpeza). */
  salasVivas(): number;
  /** Apaga as salas ociosas ou acabadas ha tempo, olhando `agoraMs`. */
  varrer(agoraMs: number): void;
  fechar(): Promise<void>;
}

interface Conexao {
  readonly ws: WebSocket;
  codigo: string | null;
  indice: number | null;
  janela: JanelaDeTaxa;
  errosSeguidos: number;
}

interface SalaViva {
  sala: Sala;
  readonly conexoes: Map<number, Conexao>;
  mesa: MesaDeTurnos | null;
  ultimoUsoMs: number;
  fimMs: number | null;
  readonly quedas: Map<number, ReturnType<typeof setTimeout>>;
}

const enviar = (c: Conexao, msg: MensagemDoServidor): void => {
  if (c.ws.readyState === c.ws.OPEN) c.ws.send(JSON.stringify({ v: VERSAO_DO_PROTOCOLO, ...msg }));
};

export function criarServidor(opcoes: OpcoesDoServidor): Promise<ServidorEmExecucao> {
  const limites: LimitesDoServidor = { ...(multiplayer as LimitesDoServidor), ...opcoes.limites };
  const agora = opcoes.agora ?? Date.now;
  const salas = new Map<string, SalaViva>();

  const http = createServer((req, res) => {
    if (req.url === '/saude') {
      res.writeHead(200, { 'content-type': 'text/plain' });
      res.end('ok');
      return;
    }
    res.writeHead(404);
    res.end();
  });
  const wss = new WebSocketServer({ noServer: true });
  http.on('upgrade', (req, socket, head) => {
    if ((req.url ?? '').split('?')[0] !== '/ws') {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => aoConectar(ws));
  });

  const paraTodos = (viva: SalaViva, msg: MensagemDoServidor): void => {
    for (const c of viva.conexoes.values()) enviar(c, msg);
  };
  const mostrarSala = (viva: SalaViva): void => {
    for (const [indice, c] of viva.conexoes) enviar(c, visaoDaSala(viva.sala, indice));
  };
  const apagar = (codigo: string): void => {
    const viva = salas.get(codigo);
    if (viva === undefined) return;
    for (const t of viva.quedas.values()) clearTimeout(t);
    salas.delete(codigo);
  };

  function iniciarPartida(viva: SalaViva): void {
    const lados = ladosDoInicio(viva.sala);
    const humanos = lados.filter((l) => l.tipo === 'humano').map((l) => l.lado);
    const semente = randomInt(1, 2_147_483_647);
    viva.mesa = criarMesaDeTurnos(humanos, limites.atrasoTicks);
    for (const [indice, c] of viva.conexoes) {
      enviar(c, {
        t: 'inicio', semente, mapa: viva.sala.mapa, lados, ladoLocal: indice,
        atrasoTicks: limites.atrasoTicks, hashACadaTicks: limites.hashACadaTicks,
      });
    }
    for (const turno of viva.mesa.inicio()) paraTodos(viva, turno);
  }

  /** O lado `lado` caiu e o tempo acabou (ou desistiu): a mesa para de esperar por ele e os clientes ficam sabendo. */
  function derrubar(viva: SalaViva, lado: number): void {
    if (viva.mesa === null || viva.fimMs !== null) return;
    for (const saida of viva.mesa.desistir(lado)) paraTodos(viva, saida);
    const todos = ladosDoInicio(viva.sala).map((l) => l.lado);
    const resultado: Record<string, ResultadoPorLado> = { [String(lado)]: 'perdeu' };
    // 1x1: quem ficou venceu. Com mais lados, quem vence so a sim sabe (o juiz e o M5).
    if (todos.length === 2) for (const l of todos) if (l !== lado) resultado[String(l)] = 'venceu';
    paraTodos(viva, { t: 'fim', resultado });
    viva.fimMs = agora();
  }

  function aoSair(c: Conexao): void {
    if (c.codigo === null || c.indice === null) return;
    const viva = salas.get(c.codigo);
    if (viva === undefined || viva.conexoes.get(c.indice) !== c) return;
    viva.conexoes.delete(c.indice);
    viva.sala = desconectar(viva.sala, c.indice);
    if (viva.conexoes.size === 0) {
      apagar(c.codigo);
      return;
    }
    if (viva.mesa === null) {
      mostrarSala(viva);
      return;
    }
    const lado = c.indice;
    paraTodos(viva, { t: 'caiu', lado, segundosParaDerrota: limites.quedaToleradaSegundos });
    viva.quedas.set(lado, setTimeout(() => derrubar(viva, lado), limites.quedaToleradaSegundos * 1000));
  }

  function tratar(c: Conexao, texto: string): void {
    const agoraMs = agora();
    const taxa = contarMensagem(c.janela, agoraMs, limites.mensagensPorSegundoMax);
    c.janela = taxa.janela;
    const leitura = taxa.passou ? lerMensagem(texto, limites.mensagemMaxBytes) : null;
    if (leitura === null || !leitura.ok) {
      const codigo = leitura === null ? 'mensagem-invalida' : leitura.codigo;
      enviar(c, { t: 'erro', codigo, texto: leitura === null ? 'mensagens demais por segundo' : leitura.texto });
      const e = contarErro(c.errosSeguidos, true);
      c.errosSeguidos = e.seguidos;
      if (e.fecha) c.ws.close();
      return;
    }
    c.errosSeguidos = contarErro(c.errosSeguidos, false).seguidos;
    const msg = leitura.msg;
    const erro = (codigo: Extract<DaSalaParaCliente, { t: 'erro' }>['codigo'], texto: string): void => enviar(c, { t: 'erro', codigo, texto });

    if (msg.t === 'criar') {
      if (c.codigo !== null) return erro('mensagem-invalida', 'voce ja esta numa sala');
      const codigo = gerarCodigo((n) => randomInt(n), new Set(salas.keys()));
      const token = randomBytes(16).toString('hex');
      const viva: SalaViva = {
        sala: criarSala(codigo, msg.nome, token), conexoes: new Map(), mesa: null, ultimoUsoMs: agoraMs, fimMs: null, quedas: new Map(),
      };
      salas.set(codigo, viva);
      viva.conexoes.set(0, c);
      c.codigo = codigo;
      c.indice = 0;
      mostrarSala(viva);
      return;
    }
    if (msg.t === 'entrar') {
      if (c.codigo !== null) return erro('mensagem-invalida', 'voce ja esta numa sala');
      const viva = salas.get(msg.codigo);
      if (viva === undefined) return erro('sala-inexistente', 'esta sala nao existe mais');
      const r = entrar(viva.sala, msg.nome, msg.token, () => randomBytes(16).toString('hex'));
      if (!r.ok) return erro(r.erro.codigo, r.erro.texto);
      viva.sala = r.sala;
      viva.ultimoUsoMs = agoraMs;
      viva.conexoes.set(r.indice, c);
      c.codigo = viva.sala.codigo;
      c.indice = r.indice;
      mostrarSala(viva);
      return;
    }
    // daqui em diante, so quem esta numa sala
    const viva = c.codigo === null ? undefined : salas.get(c.codigo);
    if (viva === undefined || c.indice === null) return erro('mensagem-invalida', 'voce nao esta numa sala');
    viva.ultimoUsoMs = agoraMs;

    if (msg.t === 'pacote' || msg.t === 'hash') {
      // o lado e o da vaga desta conexao; o que o cliente escreveu dentro do comando ja foi descartado em `lerMensagem`
      if (viva.mesa === null) return erro('mensagem-invalida', 'a partida ainda nao comecou');
      for (const saida of viva.mesa.receber(c.indice, msg)) paraTodos(viva, saida);
      return;
    }
    if (viva.mesa !== null) {
      // na partida, so "sair" faz sentido: e desistir agora (o "Desistir" do menu e o M5)
      if (msg.t === 'sair') derrubar(viva, c.indice);
      else erro('ja-comecou', 'a partida desta sala ja comecou');
      return;
    }
    const r = aplicarMensagemDoSaguao(viva.sala, c.indice, msg);
    if (!r.ok) return erro(r.erro.codigo, r.erro.texto);
    if (r.encerrada === true) {
      const codigo = viva.sala.codigo;
      for (const outro of viva.conexoes.values()) {
        if (outro !== c) enviar(outro, { t: 'erro', codigo: 'sala-inexistente', texto: 'o dono fechou a sala' });
      }
      apagar(codigo);
      c.codigo = null;
      c.indice = null;
      return;
    }
    if (msg.t === 'sair') {
      viva.conexoes.delete(c.indice);
      c.codigo = null;
      c.indice = null;
    }
    viva.sala = r.sala;
    if (r.iniciou === true) iniciarPartida(viva);
    else mostrarSala(viva);
  }

  function aoConectar(ws: WebSocket): void {
    const c: Conexao = { ws, codigo: null, indice: null, janela: { inicioMs: 0, contagem: 0 }, errosSeguidos: 0 };
    ws.on('message', (dado, ehBinario) => {
      if (ehBinario) {
        enviar(c, { t: 'erro', codigo: 'mensagem-invalida', texto: 'so texto' });
        return;
      }
      tratar(c, dado.toString('utf8'));
    });
    ws.on('close', () => aoSair(c));
    ws.on('error', () => ws.close());
  }

  function varrer(agoraMs: number): void {
    for (const [codigo, viva] of salas) {
      const ocioso = agoraMs - viva.ultimoUsoMs > limites.salaOciosaMinutos * 60_000;
      const acabou = viva.fimMs !== null && agoraMs - viva.fimMs > limites.salaDepoisDoFimMinutos * 60_000;
      if (ocioso || acabou) {
        for (const c of viva.conexoes.values()) c.ws.close();
        apagar(codigo);
      }
    }
  }
  const faxina = setInterval(() => varrer(agora()), 30_000);
  faxina.unref();

  return new Promise((resolve, reject) => {
    http.once('error', reject);
    http.listen(opcoes.porta, () => {
      resolve({
        porta: (http.address() as AddressInfo).port,
        salasVivas: () => salas.size,
        varrer,
        fechar: () => new Promise<void>((ok) => {
          clearInterval(faxina);
          for (const codigo of [...salas.keys()]) apagar(codigo);
          for (const ws of wss.clients) ws.terminate();
          wss.close(() => http.close(() => ok()));
        }),
      });
    });
  });
}

/** O ponto de entrada: `PORTA` (padrao 8787, o que o Caddy repassa). */
export async function iniciar(): Promise<void> {
  const porta = Number(process.env['PORTA'] ?? 8787);
  const servidor = await criarServidor({ porta });
  console.log(`cangaco-servidor ouvindo na porta ${servidor.porta}`);
}

// `node server/dist/principal.js` sobe o servidor; importar o modulo (o teste) nao sobe nada
if (/principal\.js$/.test(process.argv[1] ?? '')) void iniciar();
