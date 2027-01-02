import { enquadrarPosto, identificarComandante, rumoDaTropa } from './visao/comandante';
import { afastarMesa } from './visao/mesa';
import { INCLINACAO, projetar } from './visao/camera';
import { comporEntrada, aberturaDaMesa } from "./visao/abertura";
// K-TELA-SERTAO-PAGINA — a composicao da partida na pagina nova: a mesma sessao, o mesmo laco, os mesmos comandos e a mesma
// interface das outras paginas (`src/ui/`, `src/input/`, `src/rede/`), com o palco do sertao no lugar do desenho antigo.
//
// O fluxo e sempre entrada -> comando -> `sessao.passo()` -> estado novo -> tela. Nada aqui escreve no `GameState`.
import configDaBarraRapida from '../../../data/barra-rapida.json';
import configDoJornal from '../../../data/jornal.json';
import temaSertao from '../../../data/theme-sertao.json';
import { criarArquivoDaPartida, mapaDaGaveta } from '../../arquivo-da-partida';
import type { Gaveta } from '../../arquivo-da-partida';
import { gravarVitoria, proximaFase, resumoDasFases } from '../../campanha';
import { COMMIT_DO_BUILD } from '../../commit-do-build';
import { criarGravador } from '../../gravacao';
import { criarEntradaDoMapa } from '../../input/colocar';
import type { TileClicado } from '../../input/colocar';
import { criarFerramenta } from '../../input/ferramenta';
import { ligarNavegacao } from '../../input/navegacao';
import { criarSelecao } from '../../input/selecao';
import { criarSelecaoMilitar } from '../../input/selecao-militar';
import { ligarTeclado } from '../../input/teclado';
import { ligarTeclasDoTempo } from '../../input/teclas-do-tempo';
import { acompanharFimDePartida, criarLaco, nascerPausadoPelaUrl, pausarAoOcultar } from '../../laco';
import { criarPonteDeGravacao } from '../../ponte-de-gravacao';
import { criarDicasVivas } from '../../preferencias-de-dicas';
import type { DicasVivas } from '../../preferencias-de-dicas';
import type { PreferenciasVivas } from '../../preferencias-de-som';
import type { PartidaDaSala } from '../../rede/partida-da-sala';
import { lerRelato, nomeDoArquivoDoRelato, relatoDaPartida, textoDoRelato } from '../../relato';
import { DESFECHO, falasDoPasso, falasJaDitas, motivoEmTexto, objetivosNaTela, personagem, roteiroDaFase, segundosDaFala, textosDoRoteiro } from '../../roteiro-da-campanha';
import type { VistaEmTiles } from '../../tela/fundo-sonoro';
import { configDoMapa, terrenoDeRender } from '../../tela/mapa';
import { predioClicavel } from '../../tela/nevoa';
import { caixaDeTipoNoMapa } from '../../tela/predios';
import { criarSessao } from '../../sessao';
import type { Sessao } from '../../sessao';
import { criarEscaramuca } from '../../sim/cenario';
import type { Command } from '../../sim/commands';
import { classeDaUnidade } from '../../sim/condicao';
import { gameData } from '../../sim/data';
import { centroDaVila, predioNoTile } from '../../sim/selectors';
import { LADO_DO_JOGADOR } from '../../sim/state';
import type { GameState } from '../../sim/state';
import { montarAjuda } from '../../ui/ajuda';
import type { Ajuda } from '../../ui/ajuda';
import { montarAlertas } from '../../ui/alertas';
import { montarArquivo } from '../../ui/arquivo';
import { montarAvisoDeEspera } from '../../ui/aviso-de-espera';
import { montarAvisoDeOrdem, recusaDaPaz } from '../../ui/aviso-de-ordem';
import { montarAvisoDoTempo } from '../../ui/aviso-tempo';
import { montarBarra } from '../../ui/barra';
import { criarLegendaDaVida } from './interface/legenda-da-vida';
import { criarLegendaDoAlcance } from './interface/legenda-do-alcance';
import { montarBarraRapida } from '../../ui/barra-rapida';
import type { ConfigDaBarra } from '../../ui/barra-rapida';
import type { TelaDeCarregamento } from '../../ui/carregamento';
import { montarContadorDePaz } from '../../ui/contador-de-paz';
import { obrasNoArrasto } from '../../ui/desfazer';
import { montarDesistir } from '../../ui/desistir';
import { montarCaixaDeDica } from '../../ui/dicas';
import { montarDistribuicao } from '../../ui/distribuicao';
import { montarEstatisticas } from '../../ui/estatisticas';
import { montarFimDePartida } from '../../ui/fim-de-partida';
import { direcaoDoArrasto } from '../../ui/formacao';
import { montarHud } from '../../ui/hud';
import { montarJornal } from '../../ui/jornal';
import type { ConfigDoJornal } from '../../ui/jornal';
import { montarMenuBuild } from '../../ui/menu-build';
import { montarMinimapa } from '../../ui/minimapa';
import { modosDoTipo } from '../../ui/modo-do-predio';
import { montarFalas } from '../../ui/falas';
import { montarObjetivos } from '../../ui/objetivos-da-fase';
import type { OpcoesDeSom } from '../../ui/opcoes-de-som';
import { ordemDeConversao, ordemDoBotaoDireito } from '../../ui/ordem-militar';
import { bandoDoSoldado } from '../../ui/ordens-do-bando';
import { montarPainelGrupo } from '../../ui/painel-grupo';
import { montarPainelPredio } from '../../ui/painel-predio';
import { montarFaixaDePassos } from '../../ui/partida-guiada';
import { montarPlayerDaTrilha } from '../../ui/player-da-trilha';
import { buscaDoReinicio } from '../../ui/reinicio';
import { montarSecaoDoRelato } from '../../ui/relato';
import { montarRelogioDoSol } from '../../ui/relogio-do-sol';
import type { Acervo } from './acervo';
import { ligarDiagnostico } from './diagnostico';
import { bandoDoDesfecho, CENTRO_DO_DESFECHO, PARADA_DO_BANDO } from './desfecho';
import { iconeDoPredio, iconeDoRecurso, iconeNoPainel, retratoDoPersonagem, retratosDaTropa } from './interface/icones';
import { montarHudGibao } from './interface/hud-gibao';
import { criarLegendaDaAmeaca } from './interface/legenda-da-ameaca';
import { arteDoMinimapa } from './interface/arte-do-minimapa';
import { montarPalco } from './palco';
import type { Palco } from './palco';
import { guardarDesvio } from './sinais/luta';
import { criarPedidos } from './sinais/previa';
import { alvoDosComandos, fileiraDaMira, reciboDoComando } from './sinais/recibo';
import type { PerfilVivo } from './nucleo/perfil';
import { criarVisaoLocal } from './ponte/visao-local';
import { montarSom } from './som';

const SEMENTE = gameData.economia.estadoInicial.semente;

/** O `localStorage`, ou `null` quando o navegador o bloqueia (o acesso pode lancar). */
function gavetaDoNavegador(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}
const GAVETA_FECHADA: Gaveta = {
  getItem() { throw new Error('Armazenamento indisponível neste navegador.'); },
  setItem() { throw new Error('Armazenamento indisponível neste navegador.'); },
};

export interface OpcoesDaPartida {
  readonly acervo: Acervo;
  readonly estadoInicial: GameState;
  readonly ajuda?: Ajuda | null;
  readonly carregamento?: TelaDeCarregamento | null;
  readonly preferenciasDeSom?: PreferenciasVivas | null;
  /** A qualidade da imagem que o jogador escolheu; sem ela, o perfil alto. */
  readonly perfil?: PerfilVivo;
  readonly opcoesDeSom?: OpcoesDeSom | null;
  readonly guiada?: boolean;
  readonly dicas?: DicasVivas | null;
  /** A cena final da campanha: sem interface, com chuva e as ultimas falas. */
  readonly desfecho?: boolean;
  /** A partida de uma sala: a sessao em rede e o lado desta maquina. Ausente = um jogador. */
  readonly rede?: PartidaDaSala | null;
  /** O lado de quem joga fora de uma sala. So a cena de prova (`?recorte&lado=1`) muda. */
  readonly ladoLocal?: number;
}

export function iniciarPartida(o: OpcoesDaPartida): void {
  const { estadoInicial } = o;
  const rede = o.rede ?? null;
  const opcoesDeSom = o.opcoesDeSom ?? null;
  const preferenciasDeSom = o.preferenciasDeSom ?? null;
  const ladoLocal = rede?.ladoLocal ?? o.ladoLocal ?? LADO_DO_JOGADOR;
  const visao = criarVisaoLocal(ladoLocal);
  // antes do palco: sem a barra, o mapa ocupa a tela inteira
  if (o.desfecho === true) document.body.dataset['desfecho'] = '';
  const origem = rede?.sessao ?? criarSessao(estadoInicial, { ladoLocal, gravador: criarGravador(estadoInicial), novoGravador: (e) => criarGravador(e) });

  // Toda troca de partida (gaveta, relato, escaramuca, roteiro) passa por este `substituir`: a tela esquece a anterior ANTES
  // de a sessao publicar a nova. Tick e ids iguais nao provam que e a mesma partida.
  const sessao: Sessao = {
    get estado() { return origem.estado; },
    enviar: (comando) => { origem.enviar(comando); },
    passo: () => origem.passo(),
    gravador: () => origem.gravador(),
    aoMudar: (ouvinte) => origem.aoMudar(ouvinte),
    substituir(estado) {
      fecharPanorama();
      palco.reiniciar();
      entrada.aoSairDoMapa();
      ferramenta.cancelar();
      selecao.selecionar(null);
      selecaoMilitar.limpar();
      som.reiniciar();
      pedidos.reiniciar();
      falas.reiniciar();
      fechoDito = false;
      origem.substituir(estado);
      vistaInicial = palco.vista;
    },
  };

  const avisoDeEspera = rede === null ? null : montarAvisoDeEspera();
  if (rede !== null) montarDesistir(() => { rede.desistir(); });
  const ponteDeGravacao = criarPonteDeGravacao(sessao);
  const jornal = montarJornal(configDoJornal as ConfigDoJornal, gameData.tempo.tickMs, window, ladoLocal);
  const som = montarSom(preferenciasDeSom, visao);
  const abaDeOpcoes = document.getElementById('opcoes');
  const player = abaDeOpcoes === null || preferenciasDeSom === null ? null : montarPlayerDaTrilha(abaDeOpcoes, {
    estado: () => som.fundo.contadores().trilha,
    passar: () => { som.fundo.passarFaixa(); },
    alternarPausa: () => { som.fundo.alternarPausaDaTrilha(); },
  }, preferenciasDeSom);

  const pedidos = criarPedidos(rede === null ? 1 : undefined);
  /** `clicado`: a celula do clique, quando a ordem veio do mapa. */
  function enviar(comando: Command, clicado: TileClicado | null = null): void {
    sessao.enviar(comando);
    pedidos.pedir(comando, sessao.estado.tick);
    if (comando.type === 'MoveUnits') palco.desviarMarca((atuais) => guardarDesvio(atuais, sessao.estado, visao, comando, clicado));
    const recibo = reciboDoComando(sessao.estado, visao, comando);
    if (recibo !== null) palco.confirmar(recibo);
    if (comando.type === 'PlaceBlueprint') som.eventos.pedirPlanta();
    if (comando.type === 'PlaceRoad') som.eventos.pedirRua(visao.conhecido.ler(sessao.estado), comando.tiles, gameData);
  }

  const ferramenta = criarFerramenta();
  const selecao = criarSelecao();
  const selecaoMilitar = criarSelecaoMilitar();
  const ajuda = o.ajuda ?? montarAjuda(gameData);
  ligarTeclado(ferramenta, window, selecao, ajuda);

  const laco = criarLaco({
    passo: () => {
      const antes = sessao.estado;
      const depois = sessao.passo();
      if (rede !== null) { rede.aoPasso(antes, depois, performance.now()); avisoDeEspera?.atualizar(rede.aviso(performance.now())); }
      som.eventos.aoPasso(depois, depois.events.some((e) => pedidos.minha(e, depois.tick)) ? 1 : 0);
      jornal.aoPasso(depois);
      som.fundo.aoPasso(depois, antes);
    },
    tickMs: gameData.tempo.tickMs,
    velocidades: gameData.tempo.velocidadeDeJogo.opcoes,
    // numa sala a velocidade e a que o dono escolheu no saguao
    velocidadePadrao: rede?.velocidade ?? gameData.tempo.velocidadeDeJogo.padrao,
    nascerPausado: nascerPausadoPelaUrl(window.location.search),
  });
  ligarTeclasDoTempo(rede === null ? laco : rede.controleDoTempo, window);
  pausarAoOcultar(laco, document);

  /** So a tropa deste lado recebe ordem: civil nao (CLAUDE.md §1), inimigo nao. */
  function soldadosDoJogador(ids: readonly string[]): string[] {
    return ids.filter((id) => {
      const u = sessao.estado.unidades.porId[id];
      return u !== undefined && u.lado === ladoLocal && classeDaUnidade(u.tipo, gameData) === 'militar';
    });
  }
  function abrirPredioEm(tile: { readonly gx: number; readonly gy: number }): void {
    const id = predioClicavel(sessao.estado, predioNoTile(sessao.estado, tile.gx, tile.gy), ladoLocal);
    selecao.selecionar(id !== null && visao.predio(id) ? id : null);
  }

  let plantaLocal: { gx: number; gy: number; buildingId: string } | null = null;
  const entrada = criarEntradaDoMapa(ferramenta, (comando) => {
    if (comando.type === 'PlaceBlueprint') plantaLocal = comando;
    enviar(comando);
    // o arrasto do Desfazer tambem apaga as obras do jogador que ele toca
    if (comando.type === 'DemolishRoad') {
      for (const predio of obrasNoArrasto(sessao.estado, comando.tiles, gameData, ladoLocal)) enviar({ type: 'DemolishBuilding', predio });
    }
  }, abrirPredioEm, {
    aoClicarVazio(tile, ponto, somar) {
      const sobOPonto = ponto === null ? [] : palco.unidadesNoPonto(ponto);
      if (painelGrupo.mirandoConversao()) {
        for (const comando of ordemDeConversao(sessao.estado, gameData, ladoLocal, soldadosDoJogador(selecaoMilitar.ids), sobOPonto)) enviar(comando);
        painelGrupo.desarmarConversao();
        return;
      }
      // o soldado sob o cursor vence o predio da celula: e ele que o jogador mirou
      const [soldado] = soldadosDoJogador(sobOPonto);
      if (soldado !== undefined) {
        selecao.limpar();
        if (somar) selecaoMilitar.somar([soldado]); else selecaoMilitar.definir(bandoDoSoldado(sessao.estado, soldado));
        return;
      }
      if (!somar) selecaoMilitar.limpar();
      abrirPredioEm(tile);
    },
    aoCaixa(a, b, somar) {
      const soldados = soldadosDoJogador(palco.unidadesNaCaixa(a, b));
      selecao.limpar();
      if (somar) selecaoMilitar.somar(soldados); else selecaoMilitar.definir(soldados);
    },
    aoOrdenar(tile, ponto, fim) {
      const direcao = ponto === null ? null : direcaoDoArrasto(ponto, fim);
      const colunas = painelGrupo.colunas();
      const ordem = ordemDoBotaoDireito(
        sessao.estado, gameData, ladoLocal, soldadosDoJogador(selecaoMilitar.ids), tile,
        ponto === null ? [] : palco.unidadesNoPonto(ponto),
        { ...(direcao === null ? {} : { direcao }), ...(colunas === null ? {} : { colunas }) },
      );
      for (const comando of ordem.comandos) enviar(comando, tile);
      // a ordem desvia para a porta da casa que ninguem viu; as marcas ficam onde o jogador clicou, para nao contar que ela existe
      const casa = predioNoTile(sessao.estado, tile.gx, tile.gy);
      if (ordem.marcarDestino !== null) palco.marcarDestino(casa !== null && !visao.predio(casa) ? tile : ordem.marcarDestino);
    },
  });

  // A interface nasce antes do palco: ele mede a area que sobra para o mapa.
  const hud = montarHud();
  const relogioDoSol = montarRelogioDoSol(gameData.clima.ciclo.length, gameData.tempo.tickMs);
  const grupos = Object.fromEntries(Object.entries(gameData.economia.grupos).filter((par): par is [string, string[]] => Array.isArray(par[1])));
  const barraRapida = montarBarraRapida(configDaBarraRapida as ConfigDaBarra, grupos, iconeDoRecurso);
  const estatisticas = montarEstatisticas();
  const distribuicao = montarDistribuicao(enviar);
  const avisoDoTempo = montarAvisoDoTempo();
  const menu = montarMenuBuild(ferramenta, iconeDoPredio);
  const painel = montarPainelPredio(selecao, enviar, gameData.economia.mercadorias, (tipo) => modosDoTipo(gameData.producao.receitas, tipo), iconeNoPainel);
  const painelGrupo = montarPainelGrupo(selecaoMilitar, enviar, soldadosDoJogador, gameData);
  document.body.classList.add('premium');
  // predio e tropa nao ficam escolhidos ao mesmo tempo
  selecao.aoMudar(() => { if (selecao.predio !== null) selecaoMilitar.limpar(); });
  const alertas = montarAlertas(ladoLocal);
  const contadorDePaz = montarContadorDePaz();
  const avisoDeOrdem = montarAvisoDeOrdem(ladoLocal, pedidos.minha);

  const irPara = (busca: string): void => { window.location.assign(`${window.location.pathname}${busca}`); };
  const fase = estadoInicial.fase === undefined ? null : resumoDasFases().find((f) => f.id === estadoInicial.fase?.id) ?? null;
  const fimDePartida = fase === null ? montarFimDePartida(null, null, ladoLocal) : montarFimDePartida(
    { numero: fase.numero, local: fase.local, proxima: proximaFase(fase.id), motivo: (s) => motivoEmTexto(s, gameData), desfecho: textosDoRoteiro.voltarAPianco },
    {
      aoProxima() { const proxima = proximaFase(fase.id); irPara(proxima === null ? '?desfecho' : `?campanha=${proxima}`); },
      aoTentarDeNovo() { irPara(`?campanha=${fase.id}`); },
      aoMenu() { irPara(''); },
    },
  );
  const roteiro = fase === null ? null : roteiroDaFase(fase.id);
  const falas = montarFalas({ textos: textosDoRoteiro, personagem, retrato: retratoDoPersonagem, segundos: segundosDaFala });
  let fechoDito = false;
  /** A caixa de falas para o relogio; ao fechar, volta a andar so o jogo que andava. */
  function comOJogoParado(abrir: (aoFim: () => void) => void): void {
    const andava = !laco.pausado;
    laco.pausar();
    abrir(() => { if (andava) laco.retomar(); });
  }
  const objetivos = montarObjetivos(textosDoRoteiro, {
    aoVerLugar(lugar) { verLugar(lugar); },
    aoReler() { comOJogoParado((aoFim) => { falas.reler(falasJaDitas(sessao.estado), aoFim); }); },
  });
  const faixaDePassos = o.guiada === true ? montarFaixaDePassos(gameData, ladoLocal) : null;
  montarBarra(selecao, () => { ajuda.abrir(); }, selecaoMilitar);

  const navegacao = ligarNavegacao(window, configDoMapa.camera);
  const pai = document.getElementById('jogo');
  if (pai === null) throw new Error('sertao: a pagina nao tem #jogo');
  const palco: Palco = montarPalco({
    acervo: o.acervo,
    pai, entrada, navegacao, laco, visao, ferramenta,
    tropa: () => selecaoMilitar.ids, predioAberto: () => selecao.predio,
    fileira: () => fileiraDaMira(visao.conhecido.ler(sessao.estado), soldadosDoJogador(selecaoMilitar.ids), entrada.mira(), painelGrupo.colunas(), gameData),
    mirar(tile, ponto) {
      const tropa = soldadosDoJogador(selecaoMilitar.ids);
      const sobre = palco.unidadesNoPonto(ponto);
      // com o Converter armado, o clique esquerdo so converte
      if (painelGrupo.mirandoConversao()) return alvoDosComandos(ordemDeConversao(sessao.estado, gameData, ladoLocal, tropa, sobre));
      return alvoDosComandos(ordemDoBotaoDireito(sessao.estado, gameData, ladoLocal, tropa, tile, sobre).comandos);
    },
    // em rede a tela abre na vila deste lado; no solo, onde o mapa manda
    centro: o.desfecho === true ? CENTRO_DO_DESFECHO : centroDaVila(sessao.estado, gameData, ladoLocal),
  });
  const hudGibao = montarHudGibao({
    dados: gameData, selecaoMilitar, soldados: soldadosDoJogador, retratos: retratosDaTropa, cobrir: (beiras) => { palco.cobrir(beiras); },
    relogio: {
      pausado: () => laco.pausado, velocidade: () => laco.velocidade, velocidades: gameData.tempo.velocidadeDeJogo.opcoes,
      alternarPausa: () => { (rede === null ? laco : rede.controleDoTempo).alternarPausa(); },
      irPara: rede !== null ? null : (v) => {
        for (let i = 0; i < gameData.tempo.velocidadeDeJogo.opcoes.length && laco.velocidade !== v; i += 1) if (laco.velocidade < v) laco.acelerar(); else laco.desacelerar();
      },
    },
  });
  const painelDaTropa = document.getElementById('painel-grupo');
  if (painelDaTropa !== null) { criarLegendaDaVida(painelDaTropa); palco.registrar(criarLegendaDoAlcance(painelDaTropa, () => palco.mundo.sinais.alcance.celulas > 0)); palco.registrar(criarLegendaDaAmeaca(painelDaTropa, () => palco.mundo.sinais.luta.sinais)); }
  if (o.perfil !== undefined) o.perfil.ouvir((e, calmo) => { palco.usarPerfil(e, calmo); });
  o.carregamento?.atualizar(1);

  const minimapa = montarMinimapa({
    arte: arteDoMinimapa(terrenoDeRender, gameData.mapa.id),
    terreno: terrenoDeRender, tilePx: configDoMapa.tilePx, caixaDoPredio: caixaDeTipoNoMapa,
    vista: () => palco.vistaDaCamera(), centrarEm: (tile) => { palco.centrarEm(tile); }, nevoa: configDoMapa.nevoa, lado: ladoLocal,
  });
  const marcaDaDica = document.createElement('span');
  marcaDaDica.id = 'marca-da-dica';
  marcaDaDica.setAttribute('aria-hidden', 'true');
  marcaDaDica.hidden = true;
  let casaDaDica: { readonly gx: number; readonly gy: number } | null = null;
  const caixaDeDica = montarCaixaDeDica(gameData, o.dicas ?? criarDicasVivas(gavetaDoNavegador()), (tile) => { palco.centrarEm(tile); }, ladoLocal, () => soldadosDoJogador(selecaoMilitar.ids).length > 0, {
    apontar(tile) { casaDaDica = tile; if (marcaDaDica.hidden !== (tile === null)) marcaDaDica.hidden = tile === null; },
  });
  document.getElementById('dica')?.append(marcaDaDica);
  selecaoMilitar.aoMudar(() => { caixaDeDica.arrumar(); });

  let vistaInicial: Palco['vista'] | null = palco.vista;
  function enquadrarAoConstruir(s: GameState): void {
    if (vistaInicial === null) return;
    const v = palco.vista;
    if (v.x !== vistaInicial.x || v.z !== vistaInicial.z || v.pxPorCelula !== vistaInicial.pxPorCelula ||
        v.inclinacao !== vistaInicial.inclinacao || emBatalha || rede !== null || s.fase !== undefined) {
      vistaInicial = null;
      return;
    }
    if (document.body.dataset.corpo !== 'grade' || document.body.hasAttribute('data-mesa-recolhida')) return;
    const topo = document.querySelector('#menu-build .subabas')?.getBoundingClientRect().top;
    if (!topo) return;
    vistaInicial = null;
    if (ferramenta.modo !== 'nenhum' || selecaoMilitar.ids.length > 0) return;
    const cantos = [];
    for (const id of s.predios.ordem) {
      const p = s.predios.porId[id];
      if (p?.lado !== ladoLocal || p.estado === 'obra') continue;
      const [w = 1, h = 1] = gameData.predios.find(tipo => tipo.id === p.tipo)?.tamanho ?? [];
      cantos.push(p, { gx: p.gx + w - 1, gy: p.gy + h - 1 });
    }
    const alvo = aberturaDaMesa({ ...v, inclinacao: INCLINACAO.min }, cantos, topo);
    if (alvo) {
      palco.definirZoom(alvo.zoom, INCLINACAO.min);
      palco.centrarEm(alvo);
    }
  }

  // Só na entrada em combate numeroso. Respeita a reabertura manual, ordens e ferramentas.
  let emBatalha = false;
  let ultimaLeitura = -Infinity;
  const mesaDaTropa = document.getElementById('corpo-aba');
  let desvioMesa = 0, subirMesa = 0;
  function liberarDestino(): void {
    if (!mesaDaTropa) return;
    const alvo = palco.mundo.sinais.luta.destinos[0];
    let novo = 0, subir = 0;
    if (alvo && document.body.dataset.corpo === 'grupo' && !document.body.hasAttribute('data-mesa-recolhida')) {
      const r = mesaDaTropa.getBoundingClientRect();
      const p = palco.telaDaCelula(alvo);
      const centro = r.left + r.width / 2 - desvioMesa, topo = r.top + subirMesa;
      if (p.y <= innerHeight) {
        novo = afastarMesa(p, centro, r.width, topo, innerWidth);
        // Se o vão lateral não comporta a mesa, liberar o alvo central por baixo.
        if (!novo && p.y >= topo - 36 && Math.abs(p.x - centro) < r.width / 2 + 36) {
          subir = Math.max(0, Math.min(topo - 100, Math.ceil(topo + r.height - p.y + 36)));
        }
      }
    }
    novo = Math.sign(novo) * Math.ceil(Math.abs(novo) - 0.001);
    if (novo === desvioMesa && subir === subirMesa) return;
    subirMesa = subir;
    desvioMesa = novo;
    mesaDaTropa.style.translate = novo || subir ? String(novo) + 'px ' + String(-subir) + 'px' : '';
  }
  function liberarCampo(s: GameState, v: VistaEmTiles, agora: number): void {
    // Ao guardar a ferramenta, revelar a formação sob a mesa uma única vez.
    // A planta tem de existir no lado local. Nada muda ao continuar construindo.
    if (plantaLocal !== null && ferramenta.modo !== 'predio') {
      const planta = plantaLocal;
      plantaLocal = null;
      const mesa = document.getElementById('corpo-aba');
      if (mesa && ferramenta.modo === 'nenhum' && document.body.dataset.corpo === 'grade' &&
          !document.body.hasAttribute('data-mesa-recolhida') && s.predios.ordem.some(id => {
            const p = s.predios.porId[id];
            return p?.lado === ladoLocal && p.gx === planta.gx && p.gy === planta.gy && p.tipo === planta.buildingId && p.estado === 'obra';
          })) {
        const r = mesa.getBoundingClientRect();
        const topo = mesa.querySelector(".subabas")?.getBoundingClientRect().top ?? r.top;
        let sobAMesa = 0;
        for (const id of s.unidades.ordem) {
          const u = s.unidades.porId[id];
          if (u?.lado !== ladoLocal || classeDaUnidade(u.tipo, gameData) !== 'militar') continue;
          const pt = palco.telaDaCelula(u);
          if (pt.x < r.left || pt.x > r.right || pt.y < topo - 20 || pt.y > r.bottom) continue;
          if (++sobAMesa >= 2) { hudGibao.recolherMesa(); break; }
        }
      }
    }
    if (agora - ultimaLeitura < 400) return;
    ultimaLeitura = agora;
    let combatentes = 0;
    for (const id of s.unidades.ordem) {
      const u = s.unidades.porId[id];
      if (u?.lado !== ladoLocal || (u.fsm !== 'lutando' && u.fsm !== 'atirando')) continue;
      if (u.gx >= v.x0 && u.gx < v.x1 && u.gy >= v.y0 && u.gy < v.y1) combatentes++;
      if (combatentes >= 12) break;
    }
    if (!emBatalha && combatentes >= 12 && ferramenta.modo === 'nenhum' && document.body.dataset.corpo === 'grade') hudGibao.recolherMesa();
    if (combatentes >= 12) emBatalha = true;
    else if (combatentes === 0) emBatalha = false;
    document.body.toggleAttribute('data-em-batalha', emBatalha);
  }

  function atualizar(s: GameState): void {
    // a vista deste passo vem ANTES de qualquer painel: predio inimigo que saiu dela fecha sem mostrar nada
    palco.atualizar(s);
    const recusa = pedidos.ouvir(s, visao);
    if (recusa !== null) palco.recusar(recusa);
    if (selecao.predio !== null && (!visao.predio(selecao.predio) || predioClicavel(s, selecao.predio, ladoLocal) === null)) selecao.selecionar(null);
    for (const parte of [minimapa, hud, barraRapida, relogioDoSol, estatisticas, distribuicao, menu, painel, painelGrupo, alertas, contadorDePaz, avisoDeOrdem, hudGibao]) parte.atualizar(s);
    // destino que ninguem vai alcancar nao fica marcado
    if (recusaDaPaz(s.events.filter((e) => pedidos.minha(e, s.tick))) !== null) palco.apagarDestino();
    fimDePartida.atualizar(s);
    objetivos.atualizar(objetivosNaTela(s, gameData));
    // acabou: quem fala agora e o fim. A fala deste passo continua em reler
    if (s.partida === undefined) falas.noCanto(falasDoPasso(s)); else falas.calarCanto();
    if (s.fase !== undefined && s.partida?.fim === 'vitoria') gravarVitoria(gavetaDoNavegador(), s.fase.numero);
    faixaDePassos?.atualizar(s);
    caixaDeDica.atualizar(s);
    ajuda.atualizar(s);
    acompanharFimDePartida(laco, s);
    if (roteiro !== null && s.partida?.fim === 'vitoria' && !fechoDito) {
      fechoDito = true;
      falas.reiniciar();
      falas.abrir(roteiro.fecho, textosDoRoteiro.fechar, () => undefined);
    }
  }
  sessao.aoMudar(atualizar);

  const arquivo = criarArquivoDaPartida(sessao, gavetaDoNavegador() ?? GAVETA_FECHADA, gameData, () => new Date().toISOString());
  const painelDoArquivo = montarArquivo({
    aoSalvar(n) { painelDoArquivo.mostrar(arquivo.salvar(n)); },
    aoCarregar(n) {
      // save de outro mapa pede outra pagina: o mapa troca uma vez so, antes de a partida nascer
      const mapa = mapaDaGaveta(gavetaDoNavegador(), n);
      if (mapa !== null && mapa !== gameData.mapa.id) { irPara(`?gaveta=${n}`); return; }
      painelDoArquivo.mostrar(arquivo.carregar(n));
    },
    aoEscaramuca() {
      if (fase !== null) { irPara('?escaramuca'); return; }
      sessao.substituir(criarEscaramuca(SEMENTE));
      painelDoArquivo.mostrar({ ok: true, acao: 'escaramuca', tick: 0 });
    },
    aoReiniciar() { irPara(buscaDoReinicio(sessao.estado)); },
    ...(opcoesDeSom === null ? {} : { aoOpcoesDeSom: () => { opcoesDeSom.abrir(); } }),
    aoMenu() { window.location.assign(window.location.pathname); },
    gavetas: () => arquivo.gavetas(),
  });
  const temaDoRelato = temaSertao.relato;
  const secaoDoRelato = montarSecaoDoRelato({
    aoEnviar(texto) {
      const relato = relatoDaPartida(sessao.estado, COMMIT_DO_BUILD, texto, gameData);
      const nome = nomeDoArquivoDoRelato(relato, sessao.estado);
      const url = URL.createObjectURL(new Blob([textoDoRelato(relato)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = nome;
      a.click();
      URL.revokeObjectURL(url);
      secaoDoRelato.recado(temaDoRelato.baixou.replace('{arquivo}', nome), true);
    },
    aoAbrir(conteudo) {
      const leitura = lerRelato(conteudo, gameData);
      if (!leitura.ok) { secaoDoRelato.recado(temaDoRelato.recusado.replace('{motivo}', leitura.motivo), false); return; }
      sessao.substituir(leitura.estado);
      secaoDoRelato.recado(temaDoRelato.abriu.replace('{tick}', String(leitura.estado.tick)), true);
    },
  });

  // o painel abre no clique, sem esperar o passo: com o jogo pausado nao viria nenhum
  selecao.aoMudar(() => { painel.atualizar(sessao.estado); });
  atualizar(sessao.estado);
  avisoDoTempo.atualizar(laco.pausado, laco.velocidade);

  function vistaEmTiles(): VistaEmTiles {
    const v = palco.vistaDaCamera();
    const t = configDoMapa.tilePx;
    return { x0: Math.floor(v.x / t), y0: Math.floor(v.y / t), x1: Math.floor((v.x + v.width) / t), y1: Math.floor((v.y + v.height) / t) };
  }
  // Os rumos usam só as coordenadas públicas do roteiro e a câmera.
  // Uma placa lateral aponta para cada destino fora do quadro sem
  // traçar uma rota fictícia por terreno ainda desconhecido.
  const rumos = document.createElement('div');
  rumos.id = 'rumos-da-campanha';
  let roteiroDosRumos: typeof roteiro = null;
  let placas: HTMLButtonElement[] = [];
  let vistaDosRumos: VistaEmTiles | undefined;
  const nomeDoComandante = document.createElement('span');
  nomeDoComandante.id = 'comandante-em-vista';
  const retorno = document.createElement('button');
  retorno.type = 'button';
  retorno.id = 'voltar-a-tropa';
  retorno.title = 'Centralizar na tropa mais próxima do posto';
  let referencia: { gx: number; gy: number } | undefined;
  let idReferencia = '';
  let anterior: typeof palco.vista | undefined;
  let zoomPanorama = 0;
  const bussola = document.createElement('div');
  bussola.id = 'bussola-do-posto';
  bussola.setAttribute('aria-hidden', 'true');
  bussola.textContent = 'N';
  const placaDaTropa = document.createElement('span');
  placaDaTropa.id = 'origem-da-tropa';
  placaDaTropa.textContent = 'Sua tropa';
  const medida = document.createElement('div');
  medida.id = 'medida-do-posto';
  medida.setAttribute('aria-hidden', 'true');
  // Régua em linha reta entre a tropa local e o marco público.
  // Sem consultar o relevo desconhecido nem sugerir um caminho livre.
  function situarTropa(u: { gx: number; gy: number }, posto: { gx: number; gy: number }): void {
    const v = palco.vista;
    const a = palco.telaDaCelula(u);
    const b = projetar(v, posto.gx + 0.5, 0, posto.gy + 0.5);
    const dx = b.x - a.x, dy = b.y - a.y;
    const comprimento = Math.hypot(dx, dy);
    placaDaTropa.hidden = a.x < 58 || a.x > v.largura - 58 || a.y < 122 || a.y > v.altura - 80;
    medida.hidden = placaDaTropa.hidden || comprimento < 245 || b.x < 0 || b.x > v.largura || b.y < 0 || b.y > v.altura;
    placaDaTropa.style.left = Math.round(a.x) + 'px';
    placaDaTropa.style.top = Math.round(a.y) + 'px';
    if (medida.hidden) return;
    medida.style.left = Math.round(a.x + dx * (20 / comprimento)) + 'px';
    medida.style.top = Math.round(a.y + dy * (20 / comprimento) - 6) + 'px';
    medida.style.width = Math.round(comprimento - 34) + 'px';
    medida.style.transform = 'rotate(' + String(Math.atan2(dy, dx)) + 'rad)';
  }
  function fecharPanorama(): void {
    if (!anterior) return;
    if (palco.vista.pxPorCelula === zoomPanorama) palco.definirZoom(anterior.pxPorCelula, anterior.inclinacao, anterior.azimute ?? 0);
    palco.apagarLugar();
    anterior = undefined;
    bussola.remove(); placaDaTropa.remove(); medida.remove();
    rumos.classList.remove('panorama');
    vistaDosRumos = undefined;
    retorno.remove();
  }
  retorno.addEventListener('click', () => {
    fecharPanorama();
    if (referencia) palco.centrarEm(referencia);
  });
  function verLugar(lugar: { nome: string; gx: number; gy: number }): void {
    fecharPanorama();
    const s = sessao.estado, posto = roteiroDosRumos?.lugares[0];
    referencia = undefined;
    if (s.fase?.id === 'fase-07-itabaiana' && posto && lugar.gx === posto.gx && lugar.gy === posto.gy) {
      let menor = Infinity;
      for (const id of s.unidades.ordem) {
        const u = s.unidades.porId[id];
        if (!u || u.lado !== ladoLocal || classeDaUnidade(u.tipo, gameData) !== 'militar') continue;
        const d = Math.hypot(u.gx - posto.gx, u.gy - posto.gy);
        if (d < menor) { menor = d; referencia = u; idReferencia = id; }
      }
      if (referencia && menor > 10) {
        anterior = palco.vista;
        const dx = referencia.gx - posto.gx, dz = referencia.gy - posto.gy;
        const px = enquadrarPosto(anterior.largura, anterior.altura, dx, dz);
        palco.mostrarLugar(lugar, { x: posto.gx + dx / 2 + 0.5, z: posto.gy + dz / 2 + 0.5, px });
        zoomPanorama = px;
        rumos.classList.add('panorama');
        retorno.textContent = rumoDaTropa(dx, dz, menor) + ' · Voltar';
        situarTropa(referencia, posto);
        rumos.append(medida, placaDaTropa, bussola, retorno);
        return;
      }
    }
    palco.mostrarLugar(lugar);
  }
  function marcarComandante(): void {
    const s = sessao.estado;
    if (s.fase?.id === 'fase-07-itabaiana') {
      for (const id of s.unidades.ordem) {
        const u = s.unidades.porId[id];
        if (u?.tipo !== 'knight') continue;
        const nome = identificarComandante(s.fase.id, u.lado, u.tipo, visao.unidade(id));
        if (!nome) continue;
        const p = palco.telaDaCelula(u);
        const y = p.y - palco.vista.pxPorCelula * 1.36 - 12;
        if (p.x < 48 || p.x > palco.vista.largura - 48 || y < 42 || p.y > palco.vista.altura) continue;
        if (nomeDoComandante.textContent !== nome) nomeDoComandante.textContent = nome;
        nomeDoComandante.style.left = Math.round(p.x) + 'px';
        nomeDoComandante.style.top = Math.round(y) + 'px';
        if (!nomeDoComandante.isConnected) rumos.append(nomeDoComandante);
        return;
      }
    }
    nomeDoComandante.remove();
  }
  function atualizarRumos(v: VistaEmTiles): void {
    const faseAtual = sessao.estado.fase;
    const atual = faseAtual ? roteiroDaFase(faseAtual.id) : null;
    if (atual !== roteiroDosRumos) {
      roteiroDosRumos = atual;
      vistaDosRumos = undefined;
      rumos.remove();
      rumos.replaceChildren();
      placas = (atual?.lugares ?? []).map((lugar, i) => {
        const placa = document.createElement('button');
        if (faseAtual?.id === 'fase-07-itabaiana' && i === 0) placa.classList.add('posto-do-comandante');
        placa.type = 'button';
        placa.hidden = true;
        placa.textContent = String(i + 1) + ' · ' + lugar.nome;
        if (placa.classList.contains('posto-do-comandante')) {
          const acao = document.createElement('small');
          acao.textContent = 'Ver posto no mapa';
          placa.append(acao);
        }
        placa.addEventListener('click', () => { verLugar(lugar); });
        rumos.append(placa);
        return placa;
      });
      if (placas.length) document.body.append(rumos);
    }
    if (!atual) return;
    if (vistaDosRumos && vistaDosRumos.x0 === v.x0 && vistaDosRumos.x1 === v.x1 &&
      vistaDosRumos.y0 === v.y0 && vistaDosRumos.y1 === v.y1) return;
    vistaDosRumos = v;
    document.querySelectorAll<HTMLElement>('#objetivos-da-fase [data-acao="ver-lugar"]').forEach((b, i) => {
      const l = atual.lugares[i];
      if (!l) return;
      const camera = palco.vista;
      const p = projetar(camera, l.gx + 0.5, 0, l.gy + 0.5);
      const dx = p.x - camera.largura / 2, dy = p.y - camera.altura / 2;
      const setor = (Math.round(Math.atan2(dy, dx) * 4 / Math.PI) + 8) % 8;
      const rumo = p.x >= 0 && p.x < camera.largura && p.y >= 0 && p.y < camera.altura
        ? '' : '→↘↓↙←↖↑↗'.charAt(setor);
      const placa = placas[i]!;
      placa.hidden = rumo === '' || Math.abs(dx) < Math.abs(dy) || placas.length > 2;
      placa.dataset.lado = dx > 0 ? 'leste' : 'oeste';
      placa.dataset.rumo = rumo;
      b.dataset.rumo = placa.hidden ? rumo : '';
    });
  }
  function quadro(agoraMs: number): void {
    laco.tique(agoraMs);
    ponteDeGravacao.tentar();
    const vistaAtual = vistaEmTiles();
    atualizarRumos(vistaAtual);
    marcarComandante();
    if (anterior) {
      const u = sessao.estado.unidades.porId[idReferencia];
      const posto = roteiroDosRumos?.lugares[0];
      if (!u || u.lado !== ladoLocal || !posto || palco.vista.pxPorCelula !== zoomPanorama) fecharPanorama();
      else {
        referencia = u;
        situarTropa(u, posto);
        const dx = u.gx - posto.gx, dz = u.gy - posto.gy;
        const texto = rumoDaTropa(dx, dz, Math.hypot(dx, dz)) + ' · Voltar';
        if (texto !== retorno.textContent) retorno.textContent = texto;
      }
    }
    som.quadro(agoraMs, sessao.estado, vistaAtual);
    liberarCampo(sessao.estado, vistaAtual, agoraMs);
    liberarDestino();
    enquadrarAoConstruir(sessao.estado);
    player?.atualizar();
    avisoDoTempo.atualizar(laco.pausado, laco.velocidade);
    hudGibao.tempo();
    if (casaDaDica !== null) {
      const { x, y } = palco.telaDaCelula(casaDaDica);
      const posicao = 'translate(' + String(Math.round(x)) + 'px, ' + String(Math.round(y)) + 'px)';
      if (marcaDaDica.style.transform !== posicao) marcaDaDica.style.transform = posicao;
    }
    falas.tique(agoraMs, laco.pausado);
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
  // fase nova abre com as falas; a carregada no meio segue de onde estava
  const faseNova = estadoInicial.fase !== undefined && estadoInicial.tick === estadoInicial.fase.inicio;
  if (faseNova && rede === null && o.desfecho !== true) {
    const pontos = [];
    for (const id of estadoInicial.predios.ordem) {
      const p = estadoInicial.predios.porId[id];
      if (p?.lado !== ladoLocal) continue;
      const [largura = 1, altura = 1] = gameData.predios.find(tipo => tipo.id === p.tipo)?.tamanho ?? [1, 1];
      pontos.push(p, { gx: p.gx + largura - 1, gy: p.gy + altura - 1 });
    }
    const vila = pontos.length > 0;
    for (const id of estadoInicial.unidades.ordem) {
      const u = estadoInicial.unidades.porId[id];
      if (u?.lado === ladoLocal) pontos.push(u);
    }
    const abertura = comporEntrada(palco.vista, pontos, vila);
    if (abertura !== null) {
      if (abertura.recolher) hudGibao.recolherMesa();
      palco.definirZoom(abertura.zoom, abertura.inclinacao, abertura.azimute);
      palco.centrarEm(abertura);
    }
  }
  if (roteiro !== null && faseNova) comOJogoParado((aoFim) => { falas.abrir(roteiro.abertura, textosDoRoteiro.comecar, aoFim); });
  if (o.desfecho === true) {
    palco.mundo.fixarClima(1);
    enviar({ type: 'MoveUnits', unidades: bandoDoDesfecho(sessao.estado), destino: PARADA_DO_BANDO, direcao: 0, colunas: 3 });
    falas.abrir(DESFECHO, textosDoRoteiro.fim, () => { irPara(''); });
  }
  ligarDiagnostico({ sessao, enviar, laco, palco, visao, ferramenta, selecaoMilitar, som });
}
