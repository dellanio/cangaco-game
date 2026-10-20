/**
 * J-ENTREGA-SERVIDOR-DE-SALA — o servidor: HTTP so para `/saude`, WebSocket em `/ws`. Liga os sockets as regras puras
 * (`salas.ts`, `conexao.ts`) e a mesa de turnos do M3 (`src/rede/mesa-de-turnos.ts`, sem copia). O servidor NAO e a
 * sim: nao roda partida (o juiz e o M5); so sorteia, retransmite turnos e conta a queda. Aqui pode usar `crypto`.
 *
 * `criarServidor` e exportado para o teste subir o servidor numa porta livre; o `iniciar()` do fim do arquivo e o
 * que `node server/dist/principal.js` roda.
 */
import { randomBytes, randomInt } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { WebSocketServer } from 'ws';
import type { WebSocket } from 'ws';
import multiplayer from '../../data/multiplayer.json';
import type { DaSalaParaCliente, DadosDoInicio, MensagemDoServidor, ResultadoPorLado } from '../../src/rede/protocolo-da-sala';
import { VERSAO_DO_PROTOCOLO } from '../../src/rede/protocolo-da-sala';
import { criarMesaDeTurnos } from '../../src/rede/mesa-de-turnos';
import type { MesaDeTurnos } from '../../src/rede/mesa-de-turnos';
import type { DoServidor } from '../../src/rede/protocolo';
import { despausar, pedirPausa, SEM_PAUSA } from '../../src/rede/pausa';
import type { EstadoDaPausa, MotivoDeRecusaDaPausa } from '../../src/rede/pausa';
import { contarErro, contarMensagem, lerMensagem } from './conexao';
import type { JanelaDeTaxa } from './conexao';
import {
  aplicarMensagemDoSaguao, criarSala, desconectar, entrar, gerarCodigo, ladosDoInicio, visaoDaSala,
} from './salas';
import type { Sala } from './salas';
import { criarJuizEmProcesso, criarJuizEmWorker } from './juiz';
import type { JuizDaSala } from './juiz';
import { decidirDesync } from './juiz-nucleo';

export interface LimitesDoServidor {
  readonly salaOciosaMinutos: number;
  readonly salaDepoisDoFimMinutos: number;
  readonly mensagemMaxBytes: number;
  readonly mensagensPorSegundoMax: number;
  readonly quedaToleradaSegundos: number;
  readonly atrasoTicks: number;
  readonly hashACadaTicks: number;
  readonly juizAtrasoMaxTicks: number;
  readonly pausaMaxSegundos: number;
  readonly pausasPorPartida: number;
}

export interface OpcoesDoServidor {
  /** 0 = uma porta livre (o teste). */
  readonly porta: number;
  /** Sobrescreve campos de `data/multiplayer.json` (o teste reduz o tempo da queda). */
  readonly limites?: Partial<LimitesDoServidor>;
  readonly agora?: () => number;
  /** Onde o juiz roda: numa `worker_thread` (o padrao, quando o servidor roda do codigo empacotado) ou em processo. */
  readonly juiz?: 'worker' | 'processo';
  /** Onde gravar a evidencia de desync (`<codigo>-<tick>.json`). Padrao: `server/desyncs` a partir do diretorio de trabalho. */
  readonly pastaDeDesyncs?: string;
}

export interface ServidorEmExecucao {
  readonly porta: number;
  /** Quantas salas vivas (o teste confere a limpeza). */
  salasVivas(): number;
  /** O maior atraso do juiz (em ticks) visto ate agora e quantas vezes passou de `juizAtrasoMaxTicks`. */
  estatisticas(): { readonly maiorAtrasoDoJuiz: number; readonly vezesAcimaDoMaximo: number };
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
  // J-SAVE-JUIZ-NO-SERVIDOR
  juiz: JuizDaSala | null;
  humanos: number[];
  readonly hashesDosClientes: Map<number, Record<number, string>>;
  readonly hashesDoJuiz: Map<number, string>;
  readonly desyncsGravados: Set<number>;
  readonly afastados: Set<number>;
  /** O que o `inicio` disse (menos o `ladoLocal`, que e de cada um); o `retomar` o repete. */
  inicio: Omit<DadosDoInicio, 'ladoLocal'> | null;
  /** J-TELA-PAUSA-E-DESISTENCIA */
  pausa: EstadoDaPausa;
  /** Os turnos ja emitidos, em ordem (o `retomar` do M5 entrega os que vieram depois do save do juiz). */
  readonly turnosEmitidos: Array<Extract<DoServidor, { t: 'turno' }>>;
}

const enviar = (c: Conexao, msg: MensagemDoServidor): void => {
  if (c.ws.readyState === c.ws.OPEN) c.ws.send(JSON.stringify({ v: VERSAO_DO_PROTOCOLO, ...msg }));
};

export function criarServidor(opcoes: OpcoesDoServidor): Promise<ServidorEmExecucao> {
  const limites: LimitesDoServidor = { ...(multiplayer as LimitesDoServidor), ...opcoes.limites };
  const agora = opcoes.agora ?? Date.now;
  const salas = new Map<string, SalaViva>();
  const compilado = import.meta.url.endsWith('.js');
  const tipoDeJuiz = opcoes.juiz ?? (compilado ? 'worker' : 'processo');
  const pastaDeDesyncs = opcoes.pastaDeDesyncs ?? path.join(process.cwd(), 'server', 'desyncs');
  let maiorAtrasoDoJuiz = 0;
  let vezesAcimaDoMaximo = 0;

  const http = createServer((req, res) => {
    if (req.url === '/saude') {
      res.writeHead(200, { 'content-type': 'text/plain' });
      res.end('ok');
      return;
    }
    // so para quem esta na propria maquina (o Caddy nao repassa): o atraso do juiz, para medir quantas salas ela aguenta
    if (req.url === '/estatisticas') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ salas: salas.size, maiorAtrasoDoJuiz, vezesAcimaDoMaximo }));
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
    viva.juiz?.fechar();
    salas.delete(codigo);
  };

  const regrasDaPausa = { pausaMaxSegundos: limites.pausaMaxSegundos, pausasPorPartida: limites.pausasPorPartida };
  const TEXTO_DA_RECUSA: Readonly<Record<MotivoDeRecusaDaPausa, string>> = {
    'ja-pausada': 'a partida ja esta pausada',
    'sem-pausas': 'voce ja usou todas as suas pausas',
    'nao-esta-pausada': 'a partida nao esta pausada',
    'so-quem-pausou': 'so quem pausou despausa, ate o tempo maximo da pausa',
  };
  function mensagemDaPausa(viva: SalaViva, agoraMs: number): Extract<DaSalaParaCliente, { t: 'pausa' }> {
    const usadas: Record<string, number> = {};
    for (const [lado, n] of Object.entries(viva.pausa.usadas)) usadas[lado] = n;
    return {
      t: 'pausa', pausado: viva.pausa.pausadoPor !== null, por: viva.pausa.pausadoPor,
      desdeSegundos: viva.pausa.desdeMs === null ? 0 : Math.max(0, Math.floor((agoraMs - viva.pausa.desdeMs) / 1000)),
      usadas, maxSegundos: limites.pausaMaxSegundos,
    };
  }

  /** Manda a todos o que a mesa emitiu; os turnos tambem vao ao juiz e ficam guardados (o `retomar`). */
  function emitir(viva: SalaViva, saidas: readonly DoServidor[]): void {
    for (const saida of saidas) {
      if (saida.t === 'turno') {
        viva.turnosEmitidos.push(saida);
        viva.juiz?.turno(saida.tick, saida.comandos);
        // R3: o juiz atras da mesa; so o worker fica para tras de verdade (em processo e sempre 0)
        const atraso = saida.tick - (viva.juiz?.tickDoJuiz() ?? saida.tick);
        maiorAtrasoDoJuiz = Math.max(maiorAtrasoDoJuiz, atraso);
        if (atraso > limites.juizAtrasoMaxTicks) vezesAcimaDoMaximo += 1;
      }
      paraTodos(viva, saida);
    }
  }

  /** R2: confere os hashes dos clientes do `tick` com o do juiz; quem difere recebe `desync`. */
  function avaliarHashes(viva: SalaViva, tick: number): void {
    const doJuiz = viva.hashesDoJuiz.get(tick);
    const dosClientes = viva.hashesDosClientes.get(tick);
    if (doJuiz === undefined || dosClientes === undefined || viva.mesa === null || viva.juiz === null) return;
    const decisao = decidirDesync(doJuiz, dosClientes, viva.humanos.filter((l) => !viva.afastados.has(l)));
    const novos = decisao.divergentes.filter((l) => !viva.afastados.has(l));
    if (novos.length > 0 && !viva.desyncsGravados.has(tick)) {
      viva.desyncsGravados.add(tick);
      void gravarDesync(viva, tick, doJuiz, dosClientes, decisao.divergentes);
    }
    for (const lado of novos) {
      viva.afastados.add(lado);
      if (decisao.parar) {
        for (const [indice, conexao] of viva.conexoes) if (indice === lado || !viva.afastados.has(indice)) enviar(conexao, { t: 'desync', tick });
        viva.mesa.parar();
      } else {
        const conexao = viva.conexoes.get(lado);
        if (conexao !== undefined) enviar(conexao, { t: 'desync', tick });
        emitir(viva, viva.mesa.afastar(lado));
      }
    }
    if (novos.length === 0 && viva.humanos.every((l) => dosClientes[l] !== undefined || viva.afastados.has(l))) {
      viva.hashesDoJuiz.delete(tick);
      viva.hashesDosClientes.delete(tick);
    }
  }

  async function gravarDesync(viva: SalaViva, tick: number, doJuiz: string, dosClientes: Record<number, string>, divergentes: readonly number[]): Promise<void> {
    if (viva.juiz === null) return;
    const gravacao = await viva.juiz.gravacao();
    mkdirSync(pastaDeDesyncs, { recursive: true });
    writeFileSync(
      path.join(pastaDeDesyncs, `${viva.sala.codigo}-${tick}.json`),
      JSON.stringify({ codigo: viva.sala.codigo, tick, hashDoJuiz: doJuiz, hashesPorLado: dosClientes, divergentes, atrasoDoJuizEmTicks: viva.turnosEmitidos.length - viva.juiz.tickDoJuiz(), gravacao }, null, 2),
    );
  }

  function iniciarPartida(viva: SalaViva): void {
    const lados = ladosDoInicio(viva.sala);
    const humanos = lados.filter((l) => l.tipo === 'humano').map((l) => l.lado);
    const semente = randomInt(1, 2_147_483_647);
    viva.mesa = criarMesaDeTurnos(humanos, limites.atrasoTicks);
    viva.humanos = humanos;
    const dadosDoJuiz = { mapa: viva.sala.mapa, semente, lados, hashACadaTicks: limites.hashACadaTicks, nevoaCompartilhada: viva.sala.nevoaCompartilhada };
    const juiz = tipoDeJuiz === 'worker' ? criarJuizEmWorker(new URL('./juiz-worker.js', import.meta.url), dadosDoJuiz) : criarJuizEmProcesso(dadosDoJuiz);
    viva.juiz = juiz;
    juiz.aoHash((tick, hash) => {
      viva.hashesDoJuiz.set(tick, hash);
      avaliarHashes(viva, tick);
    });
    juiz.aoFim((resultado) => {
      if (viva.fimMs !== null) return;
      paraTodos(viva, { t: 'fim', resultado });
      viva.fimMs = agora();
    });
    viva.inicio = { semente, mapa: viva.sala.mapa, lados, atrasoTicks: limites.atrasoTicks, hashACadaTicks: limites.hashACadaTicks, velocidade: viva.sala.velocidade, nevoaCompartilhada: viva.sala.nevoaCompartilhada };
    for (const [indice, c] of viva.conexoes) enviar(c, { t: 'inicio', ...viva.inicio, ladoLocal: indice });
    emitir(viva, viva.mesa.inicio());
  }

  /** O lado `lado` caiu e o tempo acabou (ou desistiu): a mesa para de esperar por ele e os clientes ficam sabendo. */
  function derrubar(viva: SalaViva, lado: number): void {
    if (viva.mesa === null || viva.fimMs !== null) return;
    emitir(viva, viva.mesa.desistir(lado));
    // com o juiz, o `fim` sai quando ele roda o turno do `Surrender`; sem ele, o servidor diz o que sabe
    if (viva.juiz !== null) return;
    const todos = ladosDoInicio(viva.sala).map((l) => l.lado);
    const resultado: Record<string, ResultadoPorLado> = { [String(lado)]: 'perdeu' };
    // 1x1: quem ficou venceu. Com mais lados, quem vence so a sim sabe (o juiz e o M5).
    if (todos.length === 2) for (const l of todos) if (l !== lado) resultado[String(l)] = 'venceu';
    paraTodos(viva, { t: 'fim', resultado });
    viva.fimMs = agora();
  }

  /**
   * J-SAVE-VOLTAR-PARA-A-PARTIDA — quem volta com o token no meio da partida recebe o save do juiz e os turnos emitidos depois
   * dele (R1). Voltar antes do fim da tolerancia cancela a derrota por queda (R3). A conexao so entra na sala DEPOIS do
   * `retomar` ir embora, no mesmo trecho sincrono: nenhum turno ao vivo passa na frente dele.
   */
  async function retomarJogador(viva: SalaViva, c: Conexao, indice: number): Promise<void> {
    c.codigo = viva.sala.codigo;
    c.indice = indice;
    const antiga = viva.conexoes.get(indice);
    if (antiga !== undefined && antiga !== c) {
      viva.conexoes.delete(indice);
      antiga.ws.close();
    }
    const queda = viva.quedas.get(indice);
    if (queda !== undefined) {
      clearTimeout(queda);
      viva.quedas.delete(indice);
    }
    if (viva.juiz === null || viva.inicio === null) return;
    const { save, tick } = await viva.juiz.salvar();
    if (c.ws.readyState !== c.ws.OPEN) return;
    viva.conexoes.set(indice, c);
    enviar(c, { t: 'retomar', inicio: { ...viva.inicio, ladoLocal: indice }, save, tick, turnos: viva.turnosEmitidos.filter((t) => t.tick > tick) });
    if (viva.afastados.delete(indice)) viva.mesa?.readmitir(indice);
    paraTodos(viva, { t: 'voltou', lado: indice });
    if (viva.pausa.pausadoPor !== null) enviar(c, mensagemDaPausa(viva, agora()));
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
        juiz: null, humanos: [], hashesDosClientes: new Map(), hashesDoJuiz: new Map(), desyncsGravados: new Set(), afastados: new Set(), inicio: null, pausa: SEM_PAUSA, turnosEmitidos: [],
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
      if (viva.mesa !== null) {
        void retomarJogador(viva, c, r.indice);
        return;
      }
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
      if (msg.t === 'hash') {
        // o hash do juiz e a referencia (R2): guarda e confere quando os dois chegarem
        const doTick = viva.hashesDosClientes.get(msg.tick) ?? {};
        doTick[c.indice] = msg.hash;
        viva.hashesDosClientes.set(msg.tick, doTick);
        avaliarHashes(viva, msg.tick);
        return;
      }
      // nenhum cliente manda pacote para muito alem do turno atual
      if (msg.tick > viva.mesa.ultimoTurno() + limites.atrasoTicks + 10) return erro('mensagem-invalida', 'pacote para um tick longe demais');
      emitir(viva, viva.mesa.receber(c.indice, msg));
      return;
    }
    if (msg.t === 'pausar' || msg.t === 'despausar') {
      // a pausa segura os turnos novos na mesa: todos os clientes param no MESMO tick (o do ultimo turno emitido)
      if (viva.mesa === null) return erro('mensagem-invalida', 'a partida ainda nao comecou');
      const r = msg.t === 'pausar' ? pedirPausa(viva.pausa, c.indice, agoraMs, regrasDaPausa) : despausar(viva.pausa, c.indice, agoraMs, regrasDaPausa);
      if (!r.ok) return erro('mensagem-invalida', TEXTO_DA_RECUSA[r.motivo]);
      viva.pausa = r.estado;
      if (msg.t === 'pausar') viva.mesa.pausar();
      else emitir(viva, viva.mesa.despausar());
      paraTodos(viva, mensagemDaPausa(viva, agoraMs));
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
        estatisticas: () => ({ maiorAtrasoDoJuiz, vezesAcimaDoMaximo }),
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
