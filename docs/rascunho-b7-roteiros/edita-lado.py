import re
def ed(p, trocas):
    b=open(p,'rb').read().decode('utf8'); crlf='\r\n' in b; b=b.replace('\r\n','\n')
    for a,n in trocas:
        assert b.count(a)==1,(p,a,b.count(a)); b=b.replace(a,n)
    if crlf: b=b.replace('\n','\r\n')
    open(p,'wb').write(b.encode('utf8'))
ed('src/ui/alertas.ts',[
 ('export function montarAlertas(): Alertas {','/** `lado`: de quem e a pagina (K-TELA-LADO-LOCAL). */\nexport function montarAlertas(lado: number = LADO_DO_JOGADOR): Alertas {'),
 ('alertasDoEstado(estado);','alertasDoEstado(estado, undefined, lado);'),
 ('tropaComFome(estado, LADO_DO_JOGADOR)','tropaComFome(estado, lado)')])
ed('src/ui/desfazer.ts',[
 ('tiles: readonly { readonly gx: number; readonly gy: number }[], dados: GameData,\n','tiles: readonly { readonly gx: number; readonly gy: number }[], dados: GameData, lado: number = LADO_DO_JOGADOR,\n'),
 ('predio.lado !== LADO_DO_JOGADOR','predio.lado !== lado')])
ed('src/ui/encomenda.ts',[
 ('estado: GameState, rotulo: string, nomeDoTipo: (tipo: string) => string,\n): string | null {\n  for','estado: GameState, rotulo: string, nomeDoTipo: (tipo: string) => string, lado: number = LADO_DO_JOGADOR,\n): string | null {\n  for'),
 ('predio.lado !== LADO_DO_JOGADOR','predio.lado !== lado')])
ed('src/ui/jornal.ts',[
 ("  textos: Readonly<Record<string, TextoDaNoticia>>,\n): Noticia[] {","  textos: Readonly<Record<string, TextoDaNoticia>>, lado: number = LADO_DO_JOGADOR,\n): Noticia[] {"),
 ("e.lado !== LADO_DO_JOGADOR","e.lado !== lado"),
 ("estado: GameState, memoria: MemoriaDosVagos, limiteTicks: number,\n","estado: GameState, memoria: MemoriaDosVagos, limiteTicks: number, lado: number = LADO_DO_JOGADOR,\n"),
 ("p.lado !== LADO_DO_JOGADOR","p.lado !== lado"),
 ("export function montarJornal(config: ConfigDoJornal, tickMs: number, janela: Window = window): Jornal {","export function montarJornal(config: ConfigDoJornal, tickMs: number, janela: Window = window, lado: number = LADO_DO_JOGADOR): Jornal {"),
 ("estado.tick, config, textos);","estado.tick, config, textos, lado);"),
 ("prediosSemTrabalhador(estado, vagos, limiteVago)","prediosSemTrabalhador(estado, vagos, limiteVago, lado)")])
ed('src/ui/partida-guiada.ts',[
 ("const doJogador = (s: GameState): Predio[] =>","const doLado = (s: GameState, lado: number): Predio[] =>"),
 ("p.lado === LADO_DO_JOGADOR","p.lado === lado"),
 ("condicaoCumprida(condicao: CondicaoDoPasso, s: GameState, dados: GameData): boolean {","condicaoCumprida(condicao: CondicaoDoPasso, s: GameState, dados: GameData, lado: number = LADO_DO_JOGADOR): boolean {"),
 ("u.lado === LADO_DO_JOGADOR","u.lado === lado"),
 ("passos: readonly PassoDaPartidaGuiada[] = passosDaPartidaGuiada(dados)): number {","passos: readonly PassoDaPartidaGuiada[] = passosDaPartidaGuiada(dados), lado: number = LADO_DO_JOGADOR): number {"),
 ("!condicaoCumprida(p.condicao, s, dados)","!condicaoCumprida(p.condicao, s, dados, lado)"),
 ("export function montarFaixaDePassos(dados: GameData): FaixaDePassos {","export function montarFaixaDePassos(dados: GameData, lado: number = LADO_DO_JOGADOR): FaixaDePassos {"),
 ("passoAtual(estado, dados, passos)","passoAtual(estado, dados, passos, lado)")])
p='src/ui/partida-guiada.ts'; b=open(p,'rb').read().decode('utf8'); n=b.count('doJogador(s)'); b=b.replace('doJogador(s)','doLado(s, lado)'); open(p,'wb').write(b.encode('utf8')); print('doJogador',n)
ed('src/three/sertao/partida.ts',[
 ("montarJornal(configDoJornal as ConfigDoJornal, gameData.tempo.tickMs)","montarJornal(configDoJornal as ConfigDoJornal, gameData.tempo.tickMs, window, ladoLocal)"),
 ("obrasNoArrasto(sessao.estado, comando.tiles, gameData)","obrasNoArrasto(sessao.estado, comando.tiles, gameData, ladoLocal)"),
 ("montarAlertas()","montarAlertas(ladoLocal)"),
 ("montarFaixaDePassos(gameData)","montarFaixaDePassos(gameData, ladoLocal)"),
 ("montarAvisoDeOrdem()","montarAvisoDeOrdem(ladoLocal)")])
