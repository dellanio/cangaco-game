#!/usr/bin/env node
'use strict';

// J-SAVE-JUIZ-NO-SERVIDOR — a carga: N salas 1x1 simultaneas num servidor, cada uma com clientes SIMULADOS que so mandam
// pacotes (nada de sim do lado deles: quem faz o trabalho pesado e o juiz de cada sala, no servidor). Serve para o teste
// (`tests/J-SAVE-JUIZ-NO-SERVIDOR.test.ts`) e para MEDIR na maquina da OCI quantas salas ela aguenta:
//
//   node tools/carga-do-juiz.js --url ws://127.0.0.1:8787/ws --salas 20 --ticks 6000 --ritmo 10
//   curl http://localhost:8787/estatisticas     # na propria maquina: o maior atraso do juiz e quantas vezes passou do maximo
//
// `--ritmo` e em ticks por segundo (10 = tempo real; 0 = o mais rapido possivel, so com o servidor de teste, de relogio
// injetado: o limite de mensagens por segundo do servidor real recusaria). O resultado vai para
// test-output/J-SAVE-JUIZ-NO-SERVIDOR-carga.json (numero da corrida, nunca asserção, CLAUDE.md §8).

const fs = require('node:fs');
const WebSocket = require('ws');

const VERSAO = 2; // src/rede/protocolo-da-sala.ts: VERSAO_DO_PROTOCOLO
const ATRASO = 2;
const JANELA_DO_SERVIDOR = ATRASO + 10; // o servidor recusa pacote alem do ultimo turno + isto

function cliente(url) {
  const ws = new WebSocket(url);
  const c = { ws, ultimoTurno: 0, sala: null, inicio: null, fim: null, desync: null, erros: [], turnos: 0 };
  ws.on('message', (dado) => {
    const m = JSON.parse(dado.toString('utf8'));
    if (m.t === 'turno') { c.ultimoTurno = Math.max(c.ultimoTurno, m.tick); c.turnos += 1; }
    else if (m.t === 'sala') c.sala = m;
    else if (m.t === 'inicio') c.inicio = m;
    else if (m.t === 'fim') c.fim = m;
    else if (m.t === 'desync') c.desync = m;
    else if (m.t === 'erro') c.erros.push(m);
  });
  c.enviar = (msg) => ws.send(JSON.stringify({ v: VERSAO, ...msg }));
  c.aberto = new Promise((ok, falha) => { ws.once('open', ok); ws.once('error', falha); });
  return c;
}

const esperar = async (condicao, ms, quem) => {
  const limite = Date.now() + ms;
  while (!condicao()) {
    if (Date.now() > limite) throw new Error(`carga: esperou demais por ${quem}`);
    await new Promise((r) => setTimeout(r, 5));
  }
};

/** Roda a carga e devolve o resumo. `aposRodada` (teste) e chamado depois de cada rodada de pacotes. */
async function rodarCarga({ url, salas, ticks, ritmo = 10, aposRodada = null, comandosDoTick = () => [] }) {
  const pares = [];
  for (let i = 0; i < salas; i += 1) pares.push({ a: cliente(url), b: cliente(url) });
  await Promise.all(pares.flatMap((p) => [p.a.aberto, p.b.aberto]));
  for (const [i, p] of pares.entries()) {
    p.a.enviar({ t: 'criar', nome: `A${i}` });
    await esperar(() => p.a.sala !== null, 10_000, `a sala ${i}`);
    p.b.enviar({ t: 'entrar', codigo: p.a.sala.codigo, nome: `B${i}` });
    await esperar(() => p.b.sala !== null, 10_000, `o convidado da sala ${i}`);
    p.a.enviar({ t: 'pronto', sim: true });
    p.b.enviar({ t: 'pronto', sim: true });
    await esperar(() => p.a.sala.vagas.every((v) => v.tipo !== 'aberta' || v.pronto), 10_000, `os prontos da sala ${i}`);
  }
  // o `pronto` do convidado chega ao dono pela sala que o servidor reenvia; confere antes de iniciar
  for (const p of pares) await esperar(() => p.a.sala.vagas.filter((v) => v.pronto).length === 2, 10_000, 'os dois prontos');
  const inicio = Date.now();
  for (const p of pares) p.a.enviar({ t: 'iniciar' });
  await Promise.all(pares.map((p) => esperar(() => p.a.inicio !== null && p.b.inicio !== null, 10_000, 'o inicio')));

  let proximo = ATRASO + 1;
  const passoMs = ritmo > 0 ? 1000 / ritmo : 0;
  while (proximo <= ticks) {
    // dentro da janela que o servidor aceita (o ultimo turno visto pelos DOIS + a folga)
    await esperar(() => pares.every((p) => proximo <= Math.min(p.a.ultimoTurno, p.b.ultimoTurno) + JANELA_DO_SERVIDOR - 2), 30_000, `a janela do tick ${proximo}`);
    for (const p of pares) {
      p.a.enviar({ t: 'pacote', tick: proximo, comandos: comandosDoTick(proximo, 0) });
      p.b.enviar({ t: 'pacote', tick: proximo, comandos: comandosDoTick(proximo, 1) });
    }
    proximo += 1;
    if (aposRodada !== null) aposRodada();
    if (passoMs > 0) await new Promise((r) => setTimeout(r, passoMs));
  }
  // os turnos que faltam chegarem aos clientes
  await Promise.all(pares.map((p) => esperar(() => Math.min(p.a.ultimoTurno, p.b.ultimoTurno) >= ticks, 120_000, 'os ultimos turnos')));
  const duracaoMs = Date.now() - inicio;
  const resumo = {
    salas, ticks, ritmo, duracaoMs,
    desyncs: pares.filter((p) => p.a.desync !== null || p.b.desync !== null).length,
    erros: pares.flatMap((p) => [...p.a.erros, ...p.b.erros]).map((e) => e.codigo),
    turnosPorSala: pares.map((p) => p.a.turnos),
  };
  for (const p of pares) { p.a.ws.close(); p.b.ws.close(); }
  return resumo;
}

function argumentos(argv) {
  const get = (nome, padrao) => {
    const i = argv.indexOf(`--${nome}`);
    return i >= 0 ? argv[i + 1] : padrao;
  };
  return { url: get('url', 'ws://127.0.0.1:8787/ws'), salas: Number(get('salas', 20)), ticks: Number(get('ticks', 6000)), ritmo: Number(get('ritmo', 10)) };
}

if (require.main === module) {
  const a = argumentos(process.argv.slice(2));
  rodarCarga(a).then(async (resumo) => {
    const http = a.url.replace(/^ws/, 'http').replace(/\/ws$/, '');
    let estatisticas = null;
    try { estatisticas = await (await fetch(`${http}/estatisticas`)).json(); } catch { /* o Caddy nao repassa /estatisticas: rode o curl na maquina */ }
    fs.mkdirSync('test-output', { recursive: true });
    fs.writeFileSync('test-output/J-SAVE-JUIZ-NO-SERVIDOR-carga.json', JSON.stringify({ ...resumo, estatisticas }, null, 2));
    console.log(JSON.stringify({ ...resumo, turnosPorSala: undefined, estatisticas }, null, 2));
    process.exit(resumo.desyncs === 0 && resumo.erros.length === 0 ? 0 : 1);
  }).catch((e) => { console.error(e.message); process.exit(1); });
}

module.exports = { rodarCarga };
