# aplica o conserto da espera por passo nos tres roteiros da sala (rodar na raiz da arvore)
import sys; S='C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad'; sys.path.insert(0,S)
from ed import ed
ed('tools/shots/_sala.js',[
("/** Os ticks que as duas paginas viram em comum",
"""/**
 * Espera a pagina chegar ao passo `passo` do jogo (K-ENTREGA-ESPERA-PELO-PASSO). Sem placa de video, duas paginas andam a uns 6
 * passos por segundo, e menos com a maquina ocupada: esperar segundos fixos media a maquina, e nao o jogo. O `limite` so existe
 * para acusar pagina travada. Devolve o passo visto e quanto levou, que vao para a evidencia e nunca para uma exigencia.
 */
async function esperarPasso(page, passo, { limite = ESPERA_DA_PAGINA, intervalo = 250 } = {}) {
  const inicio = Date.now();
  for (;;) {
    const visto = await page.evaluate(() => window.__cangaco.tickEHash().tick);
    const ms = Date.now() - inicio;
    if (visto >= passo) return { passo: visto, segundos: Math.round(ms / 100) / 10 };
    if (ms >= limite) throw new Error(`a pagina parou no passo ${visto}: esperava o ${passo} em ate ${limite / 1000} s`);
    await new Promise((r) => setTimeout(r, intervalo));
  }
}

/** Os ticks que as duas paginas viram em comum"""),
("salaIniciada, compararHistorias };","salaIniciada, esperarPasso, compararHistorias };")])
ed('tools/shots/J-SAVE-VOLTAR-PARA-A-PARTIDA.js',[
("salaIniciada, compararHistorias }","salaIniciada, esperarPasso, compararHistorias }"),
("    await A.waitForTimeout(8000);\n","    const antes = await esperarPasso(B, 80);\n"),
("    // 12 s de jogo com os dois, e os hashes\n    await A.waitForTimeout(12_000);\n",
 "    // os dois jogam mais 70 passos, e os hashes\n    const depois = [await esperarPasso(B, voltou + 70), await esperarPasso(A, voltou + 70)];\n"),
("ultimoA, ultimoB, captura: partidaB }","ultimoA, ultimoB, esperas: { antes, depois }, captura: partidaB }")])
ed('tools/shots/J-TERRENO-MAPAS-PARA-QUATRO.js',[
("compararHistorias }","esperarPasso, compararHistorias }"),
("    await A.waitForTimeout(20_000);\n","    const esperas = [await esperarPasso(A, 200), await esperarPasso(B, 200)];\n"),
("ultimoA, ultimoB, capturas:","ultimoA, ultimoB, esperas, capturas:")])
ed('tools/shots/J-TELA-PAUSA-E-DESISTENCIA.js',[
("ambiente, salaIniciada }","ambiente, salaIniciada, esperarPasso }"),
("    await A.waitForTimeout(3000);\n","    const antes = await esperarPasso(A, 30);\n"),
("    await A.waitForTimeout(2500);\n","    const depois = [await esperarPasso(A, a2 + 20), await esperarPasso(B, b2 + 20)];\n"),
("ticksDepoisDeDespausar: [a3, b3],","ticksDepoisDeDespausar: [a3, b3], esperas: { antes, depois },")])
