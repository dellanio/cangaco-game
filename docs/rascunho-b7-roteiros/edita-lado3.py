exec(open('../edita-lado.py').read().split("ed('src/ui/alertas.ts'")[0])
ed('src/three/sertao/sinais/previa.ts',[
 ("/** Os pedidos desta mao a espera da regra. O evento da recusa nao diz de quem e: a de outro bando nao pode soar aqui. */\nexport function criarPedidos(): { pedir(c: Command, tick: number): void; ouvir(estado: GameState, visao: VisaoLocal): RecusaNoChao | null; reiniciar(): void } {\n",
  """export interface Pedidos {
  pedir(c: Command, tick: number): void;
  ouvir(estado: GameState, visao: VisaoLocal): RecusaNoChao | null;
  /** Esta recusa responde a um comando que saiu desta mao ha pouco? */
  minha(e: GameEvent, tick: number): boolean;
  reiniciar(): void;
}

/**
 * Os pedidos desta mao a espera da regra. O evento da recusa nao diz de quem e: a de outro bando nao pode soar nem escrever aqui.
 * `demora`: em quantos passos a resposta vem, no maximo (1 no solo; em rede, o atraso do comando).
 */
export function criarPedidos(demora: number = ESPERA): Pedidos {
  const ultimo = new Map<string, number>();
"""),
 ("    pedir(c, tick) { if (ehNoChao(c)) lista.push({ c, desde: tick }); },\n","    pedir(c, tick) { ultimo.set(c.type, tick); if (ehNoChao(c)) lista.push({ c, desde: tick }); },\n    minha: (e, tick) => e.type === 'command-rejected' && tick - (ultimo.get(e.command) ?? -Infinity) <= demora,\n"),
 ("    reiniciar() { lista = []; },\n  };\n}","    reiniciar() { lista = []; ultimo.clear(); },\n  };\n}")])
ed('src/ui/aviso-de-ordem.ts',[
 ("export function montarAvisoDeOrdem(lado: number = LADO_DO_JOGADOR): AvisoDeOrdem {","/** `ehMinha`: a recusa e de um comando desta pagina. Sem ela, toda recusa do passo conta (a partida solo das paginas antigas). */\nexport function montarAvisoDeOrdem(lado: number = LADO_DO_JOGADOR, ehMinha: (e: GameEvent, tick: number) => boolean = () => true): AvisoDeOrdem {"),
 ("textoDaRecusa(estado.events, segundosDePazRestantes(estado))","textoDaRecusa(estado.events.filter((e) => ehMinha(e, estado.tick)), segundosDePazRestantes(estado))")])
ed('src/three/sertao/partida.ts',[
 ("montarAvisoDeOrdem(ladoLocal)","montarAvisoDeOrdem(ladoLocal, pedidos.minha)"),
 ("  const pedidos = criarPedidos();\n","  const pedidos = criarPedidos(rede === null ? 1 : undefined);\n"),
 ("  // A conta diz ao som que a recusa do proximo passo e deste jogador.\n  let comandosDoJogador = 0;\n",""),
 ("    comandosDoJogador += 1;\n",""),
 ("      const doJogador = comandosDoJogador;\n      comandosDoJogador = 0;\n",""),
 ("      som.eventos.aoPasso(depois, doJogador);","      som.eventos.aoPasso(depois, depois.events.some((e) => pedidos.minha(e, depois.tick)) ? 1 : 0);"),
 ("      comandosDoJogador = 0;\n","")])
