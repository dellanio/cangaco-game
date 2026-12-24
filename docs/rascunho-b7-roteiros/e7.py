import sys; sys.path.insert(0,'..'); from ed import ed
for f in ('src/main.ts','src/three/partida.ts'):
    ed(f,[
     ("montarJornal(configDoJornal as ConfigDoJornal, gameData.tempo.tickMs);","montarJornal(configDoJornal as ConfigDoJornal, gameData.tempo.tickMs, window, ladoLocal);"),
     ("obrasNoArrasto(sessao.estado, comando.tiles, gameData))","obrasNoArrasto(sessao.estado, comando.tiles, gameData, ladoLocal))"),
     ("montarAlertas();","montarAlertas(ladoLocal);"),
     ("montarAvisoDeOrdem();","montarAvisoDeOrdem(ladoLocal);"),
     ("montarFaixaDePassos(gameData)","montarFaixaDePassos(gameData, ladoLocal)")])
ed('src/three/sertao/efeitos/golpes.ts',[
 ("      const p = tirar((q) => q.alvoUnidade === undefined && q.de.id === e.atacante);\n",
  "      // o tiro acerta quem estava na celula no comeco do passo: a facada do mesmo homem noutro lugar nao e a flecha dele\n      const levou = antes.unidades.porId[e.alvo];\n      const p = tirar((q) => q.alvoUnidade === undefined && q.de.id === e.atacante && q.alvoTile.gx === levou?.gx && q.alvoTile.gy === levou.gy);\n")])
