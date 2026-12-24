// Corre DENTRO da pagina (`aba.evaluate`): por isso nao le nada de fora da funcao.

/** Anda a partida pausada ate o passo pedido. A partida encerrada nao anda mais (`laco.avancar` volta sem fazer nada), entao a espera
 *  reprova na hora, com o passo e o resultado, em vez de rodar para sempre. */
export async function ateOPassoNaPagina(alvo) {
  const { laco, estado } = window.__sertao;
  while (estado().tick < alvo) {
    const antes = estado().tick;
    // um quadro a cada 200 passos: sem placa de video o quadro custa segundos, e a partida, um milesimo por passo
    laco.avancar(Math.min(200, alvo - antes));
    const { tick, partida } = estado();
    if (partida !== undefined && tick < alvo) throw new Error(`espera: a partida acabou no passo ${tick}, antes do ${alvo} pedido (${partida.fim ?? JSON.stringify(partida)})`);
    if (tick === antes) throw new Error(`espera: a partida nao saiu do passo ${tick} a caminho do ${alvo}`);
    await new Promise((r) => { window.requestAnimationFrame(r); });
  }
}
