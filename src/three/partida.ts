// Entrada do Vite. Ate a F04, isto era `export {}` — o render nao existia.
//
// A Sessao (src/sessao.ts) e dona do GameState e da fila de comandos; render, HUD
// e painel recebem o estado por chamada (`atualizar`), nunca guardam referencia no
// momento da criacao.
//
// O LACO (src/laco.ts, F11a) e quem faz o tempo passar: a cada quadro do navegador ele roda
// os `passo()` devidos a `TICK_MS`. Desde a F11a o clique so ENFILEIRA o comando; ele so e
// aplicado no proximo passo — e, com o jogo pausado, so quando o jogador retomar.
//
// A ferramenta ativa (F06) tambem nasce aqui, mas NAO e estado de jogo: e o que o
// jogador tem na mao (qual planta fantasma), some com Esc e nunca entra em
// GameState.
import { LADO_DO_JOGADOR } from '../sim/state';
import type { GameState } from '../sim/state';
import { gameData } from '../sim/data';
import { criarSessao } from '../sessao';
import type { Sessao } from '../sessao';
import type { Gaveta } from '../arquivo-da-partida';
import { criarGravador } from '../gravacao';
import { criarPonteDeGravacao } from '../ponte-de-gravacao';
import { acompanharFimDePartida, criarLaco, nascerPausadoPelaUrl, pausarAoOcultar } from '../laco';
import { iniciarJogo } from './game';
import type { LayerFactory } from './layers/contracts';
import { createVisibilityMask } from './layers/visibility';
import { centroInicialDaTela } from './centro-inicial';
import { montarHud } from '../ui/hud';
import { montarBarraRapida } from '../ui/barra-rapida';
import type { ConfigDaBarra } from '../ui/barra-rapida';
import configDaBarraRapida from '../../data/barra-rapida.json';
import { montarJornal } from '../ui/jornal';
import type { ConfigDoJornal } from '../ui/jornal';
import configDoJornal from '../../data/jornal.json';
import { montarEstatisticas } from '../ui/estatisticas';
import { montarDistribuicao } from '../ui/distribuicao';
import { montarMenuBuild } from '../ui/menu-build';
import { resolvedorDeIcones } from '../ui/icones';
import type { IconesDoManifesto } from '../ui/icones';
import manifestoJson from '../../assets/manifest.json';
import { urlsDeSprites } from '../render/sprites-urls';
import { depuracaoRegistrada } from '../render/registro-de-depuracao';
import { montarPainelPredio } from '../ui/painel-predio';
import { modosDoTipo } from '../ui/modo-do-predio';
import { montarAlertas } from '../ui/alertas';
import { montarAvisoDoTempo } from '../ui/aviso-tempo';
import { montarFimDePartida } from '../ui/fim-de-partida';
import { montarAvisoDeEspera } from '../ui/aviso-de-espera';
import { montarDesistir } from '../ui/desistir';
import type { PartidaDaSala } from '../rede/partida-da-sala';
import { montarObjetivoDaFase } from '../ui/objetivo-da-fase';
import { gravarVitoria, objetivoEmTexto, proximaFase, resumoDasFases } from '../campanha';
import { montarFaixaDePassos } from '../ui/partida-guiada';
import { montarCaixaDeDica } from '../ui/dicas';
import { montarSecaoDoRelato } from '../ui/relato';
import { lerRelato, nomeDoArquivoDoRelato, relatoDaPartida, textoDoRelato } from '../relato';
import { COMMIT_DO_BUILD } from '../commit-do-build';
import { criarDicasVivas } from '../preferencias-de-dicas';
import type { DicasVivas } from '../preferencias-de-dicas';
import { montarAjuda } from '../ui/ajuda';
import type { Ajuda } from '../ui/ajuda';
import type { TelaDeCarregamento } from '../ui/carregamento';
import { montarBarra } from '../ui/barra';
import { montarArquivo } from '../ui/arquivo';
import { buscaDoReinicio } from '../ui/reinicio';
import { criarArquivoDaPartida, mapaDaGaveta } from '../arquivo-da-partida';
import { criarFerramenta } from '../input/ferramenta';
import { criarSelecao } from '../input/selecao';
import { criarEntradaDoMapa } from '../input/colocar';
import { obrasNoArrasto } from '../ui/desfazer';
import { ligarTeclado } from '../input/teclado';
import { ligarTeclasDoTempo } from '../input/teclas-do-tempo';
import { ligarNavegacao } from '../input/navegacao';
import { configDoMapa, terrenoDeRender } from '../render/mapa';
import { caixaDeTipoNoMapa } from '../render/predios';
import { montarMinimapa } from '../ui/minimapa';
import { predioNoTile } from '../sim/selectors';
import { predioClicavel } from '../render/nevoa';
import { classeDaUnidade } from '../sim/condicao';
import { criarSelecaoMilitar } from '../input/selecao-militar';
import { montarPainelGrupo } from '../ui/painel-grupo';
import { montarBarraDaTropa } from '../ui/barra-da-tropa';
import { visualPremium } from '../render/visual-premium-regra';
import { montarContadorDePaz } from '../ui/contador-de-paz';
import { montarAvisoDeOrdem, recusaDaPaz } from '../ui/aviso-de-ordem';
import { ordemDeConversao, ordemDoBotaoDireito } from '../ui/ordem-militar';
import { bandoDoSoldado } from '../ui/ordens-do-bando';
import { direcaoDoArrasto } from '../ui/formacao';
import { criarEscaramuca } from '../sim/cenario';
import type { Command } from '../sim/commands';
import { criarCamadaDeSom, urlsDosSons } from '../render/som';
import type { SonsDoManifesto, TabelaDeSom, ContadoresDeSom } from '../render/som';
import { criarTocadorDeFaixasDoNavegador, criarTocadorDeLacoDoNavegador, criarTocadorDeVozesDoNavegador, criarTocadorDoNavegador } from '../render/tocador-de-som';
import { montarPlayerDaTrilha } from '../ui/player-da-trilha';
import { montarRelogioDoSol } from '../ui/relogio-do-sol';
import { criarSomDoTrabalho } from '../render/som-do-trabalho';
import type { ContadoresDoTrabalho, DadosDoTrabalho } from '../render/som-do-trabalho';
import { criarFundoSonoro } from '../render/fundo-sonoro';
import type { ContadoresDoFundo, DadosDoFundo, VistaEmTiles } from '../render/fundo-sonoro';
import { urlsDeArquivosDeSom } from '../render/sprites-urls';
import tabelaDeSom from '../../data/som.json';
import temaSertao from '../../data/theme-sertao.json';
import { canalDoSom, volumeEfetivo } from '../preferencias-de-som';
import type { PreferenciasVivas } from '../preferencias-de-som';
import type { OpcoesDeSom } from '../ui/opcoes-de-som';

// C-IA-03c — o botao "Nova escaramuca" do painel H comeca a escaramuca no meio do jogo.
const SEMENTE = gameData.economia.estadoInicial.semente;

/** I-TELA-MENU-DA-CAMPANHA — o `localStorage`, ou `null` quando o navegador o bloqueia (o acesso pode lancar). */
function gavetaDoNavegador(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

declare global {
  interface Window {
    __cangacoPartida?: {
      estadoSerializado(): string;
      /** I-TELA-MENU-DA-CAMPANHA — HARNESS: o mapa da pagina (o id e o terreno de um tile), para o roteiro
       *  conferir que a fase abriu com o mapa dela. */
      mapa(): { readonly id: string; readonly hash: string };
      terreno(gx: number, gy: number): string | null;
    };
    /** H-TELA-CAMADA-DE-SOM — HARNESS: os contadores da camada de som, para o roteiro. */
    __cangacoSom?: {
      contadores(): ContadoresDeSom & { readonly fundo: ContadoresDoFundo; readonly trabalho: ContadoresDoTrabalho };
      trilha(): Record<string, { readonly tocando: boolean; readonly tempo: number; readonly volume: number }>;
    };
  }
}

/**
 * E-TELA-MENU-INICIAL — monta o jogo inteiro em cima de `estadoInicial`. Antes do menu isto era o
 * corpo do modulo, e a partida vinha da URL; agora quem escolhe e o `inicio.ts` (menu ou URL,
 * `escolha-da-partida.ts`), e o Phaser so nasce aqui, depois da escolha. A ajuda que o menu ja
 * montou vem junto: o `#ajuda` e montado uma vez so.
 */
export function iniciarPartida(
  estadoInicial: GameState, ajudaDoMenu: Ajuda | null = null, carregamento: TelaDeCarregamento | null = null,
  /** H-TELA-OPCOES-E-VOLUME — o volume escolhido (o mesmo do menu) e a caixa que o muda. */
  preferenciasDeSom: PreferenciasVivas | null = null, opcoesDeSom: OpcoesDeSom | null = null,
  /** I-TELA-PARTIDA-GUIADA — o Aprender a jogar: a faixa de passos por cima do jogo livre. */
  guiada = false,
  /** I-TELA-DICAS-NA-PRIMEIRA-VEZ — as dicas ligadas e as ja vistas (as mesmas das Opcoes). */
  dicas: DicasVivas | null = null,
  /** J-TELA-SALA-POR-LINK — a partida de uma sala (M4): a sessao em rede e o lado desta maquina. Ausente = solo. */
  rede: PartidaDaSala | null = null,
  createLayers?: LayerFactory,
): void {
  // J-SAVE-LADO-DO-COMANDO (R7): o lado que esta maquina controla. No solo e o do jogador; numa sala (M3/M4), o da vaga
  const ladoLocal = rede?.ladoLocal ?? LADO_DO_JOGADOR;
  // MIG-004-INT: ONE solo visibility mask for the explicit local side, shared by the renderer, every layer,
  // picking and the building panel. It never replaces the original ownership/military filters below.
  const visibilidade = createVisibilityMask(ladoLocal);
  const origem = rede?.sessao ?? criarSessao(estadoInicial, { ladoLocal, gravador: criarGravador(estadoInicial), novoGravador: (e) => criarGravador(e) });
  // Reset BEFORE Sessao publishes the replacement: tick/id equality is not identity.
  // All solo replacement paths (drawer, report, new match, harness) share this seam.
  const sessao: Sessao = {
    get estado() { return origem.estado; },
    enviar: (comando) => origem.enviar(comando),
    passo: () => origem.passo(),
    gravador: () => origem.gravador(),
    aoMudar: (ouvinte) => origem.aoMudar(ouvinte),
    substituir(estado) {
      jogo.reiniciarApresentacao();
      entrada.aoSairDoMapa();
      ferramenta.cancelar();
      selecao.selecionar(null);
      selecaoMilitar.limpar();
      som.reiniciar();
      fundo.reiniciar();
      comandosDoJogador = 0;
      origem.substituir(estado);
    },
  };
  const avisoDeEspera = rede === null ? null : montarAvisoDeEspera();
  if (rede !== null) montarDesistir(() => { rede.desistir(); });
  const ponteDeGravacao = criarPonteDeGravacao(sessao);
  // I-TELA-JORNAL — o jornal das noticias importantes; le os eventos de cada passo
  const jornal = montarJornal(configDoJornal as ConfigDoJornal, gameData.tempo.tickMs, window, ladoLocal);
  // H-TELA-CAMADA-DE-SOM — o som le os eventos de cada passo e toca no fim do quadro. O arquivo
  // vem do manifesto (secao `sons`) pela URL do bundler; sem arquivo, o id e silencio.
  const urlsDeSom = {
    ...urlsDosSons((manifestoJson as unknown as { sons?: SonsDoManifesto }).sons, urlsDeArquivosDeSom),
    // I-TELA-TRILHA-SONORA: as faixas da trilha, da secao propria do manifesto
    ...urlsDosSons((manifestoJson as unknown as { trilha?: SonsDoManifesto }).trilha, urlsDeArquivosDeSom),
  };
  const tocadorDaTrilha = criarTocadorDeFaixasDoNavegador(urlsDeSom);
  const tabela = tabelaDeSom as TabelaDeSom;
  const volumeDoSom = (id: string): number =>
    (preferenciasDeSom === null ? 1 : volumeEfetivo(preferenciasDeSom.atual, canalDoSom(tabela.sons, id)));
  const som = criarCamadaDeSom(tabela, new Set(Object.keys(urlsDeSom)), criarTocadorDoNavegador(urlsDeSom), volumeDoSom);
  // H-TELA-AMBIENTE-E-MUSICA — o ambiente em laco, o sino da Bodega e a musica da paz e do combate
  const fundo = criarFundoSonoro({
    dados: tabelaDeSom as DadosDoFundo,
    disponiveis: new Set(Object.keys(urlsDeSom)),
    tocador: criarTocadorDeLacoDoNavegador(urlsDeSom),
    // I-TELA-TRILHA-SONORA: a playlist na camada da paz
    tocadorDaTrilha,
    volume: volumeDoSom,
    pedir: (id, tile) => { som.pedir(id, tile); },
    tickMs: gameData.tempo.tickMs,
  });
  // I-TELA-TRILHA-SONORA — o player da trilha na aba Opcoes: o nome, pausar, passar e os volumes
  const abaDeOpcoes = document.getElementById('opcoes');
  const player = abaDeOpcoes === null || preferenciasDeSom === null ? null : montarPlayerDaTrilha(abaDeOpcoes, {
    estado: () => fundo.contadores().trilha,
    passar: () => { fundo.passarFaixa(); },
    alternarPausa: () => { fundo.alternarPausaDaTrilha(); },
  }, preferenciasDeSom);
  // H-TELA-SOM-DO-TRABALHO-NA-DISTANCIA — os lacos de trabalho (a obra, a estrada, a pedra), do
  // estado da unidade, com lugar e teto de vozes
  const trabalho = criarSomDoTrabalho({
    dados: (tabelaDeSom as unknown as { trabalho: DadosDoTrabalho }).trabalho,
    raioTiles: tabela.distancia?.raioTiles ?? 0,
    disponiveis: new Set(Object.keys(urlsDeSom)),
    tocador: criarTocadorDeVozesDoNavegador(urlsDeSom),
    volume: volumeDoSom,
  });
  // Todo comando do jogador passa por aqui: a conta diz ao som que a recusa do proximo passo e
  // do jogador, e a planta posicionada pede o som seco no quadro do clique (GDD §10).
  let comandosDoJogador = 0;
  function enviar(comando: Command): void {
    sessao.enviar(comando);
    comandosDoJogador += 1;
    if (comando.type === 'PlaceBlueprint') som.pedirPlanta();
    // H-TELA-SOM-DO-TRABALHO-NA-DISTANCIA: o tile de rua pedido, um som por arrasto aceito
    if (comando.type === 'PlaceRoad') som.pedirRua(sessao.estado, comando.tiles, gameData);
  }
  const ferramenta = criarFerramenta();
  // O predio aberto no painel (F13b). Estado de interface, como a ferramenta.
  const selecao = criarSelecao();
  // F26b — o grupo militar na mao. Estado de interface, como a selecao de predio: as duas
  // nao convivem (selecionar soldado fecha o painel; abrir predio solta o grupo).
  const selecaoMilitar = criarSelecaoMilitar();
  // A ajuda (F-D1) precisa do `#logo` ja no DOM, e ele e estatico no index.html —
  // entao ela pode nascer antes do resto da interface. Quem a abre e o teclado, e
  // e por isso que ela e o quarto parametro: com a ajuda aberta, o `Esc` e dela.
  const ajuda = ajudaDoMenu ?? montarAjuda(gameData);
  // H-TELA-OPCOES-E-VOLUME — as opcoes de som: desde a I-TELA-PARTIDA-NAS-OPCOES, o botao mora no bloco Partida da aba
  // Opcoes (`montarArquivo`, `aoOpcoesDeSom`), e nao mais na caixa do H
  ligarTeclado(ferramenta, window, selecao, ajuda);

  // O laco. `?pausado` na URL o faz NASCER pausado: e o que o runner de screenshot usa para todo
  // roteiro comecar no tick 0, sem a janela de ticks que existiria entre carregar a pagina e
  // pausar depois do aperto de mao. Nao e superficie de jogador.
  const laco = criarLaco({
    passo: () => {
      const doJogador = comandosDoJogador;
      comandosDoJogador = 0;
      const antes = sessao.estado;
      const depois = sessao.passo();
      // J-TELA-SALA-POR-LINK: o passo que nao andou e o jogo esperando o turno de alguem
      if (rede !== null) { rede.aoPasso(antes, depois, performance.now()); avisoDeEspera?.atualizar(rede.aviso(performance.now())); }
      som.aoPasso(depois, doJogador);
      // I-TELA-JORNAL: as noticias do passo (le os eventos, como o som)
      jornal.aoPasso(depois);
      fundo.aoPasso(depois, antes);
    },
    tickMs: gameData.tempo.tickMs,
    velocidades: gameData.tempo.velocidadeDeJogo.opcoes,
    // J-TELA-PAUSA-E-DESISTENCIA: numa sala, a velocidade e a que o dono escolheu no saguao (fixa)
    velocidadePadrao: rede?.velocidade ?? gameData.tempo.velocidadeDeJogo.padrao,
    nascerPausado: nascerPausadoPelaUrl(window.location.search),
  });
  // numa sala a pausa e do servidor (para os dois no mesmo tick) e a velocidade e fixa: so a tecla de pausa fica, pelo controle da sala
  ligarTeclasDoTempo(rede === null ? laco : rede.controleDoTempo, window);
  // aba oculta pausa; voltar a aba NAO retoma (o jogador aperta P)
  pausarAoOcultar(laco, document);

  // So enfileira. Quem roda o passo que aplica o comando e o laco.
  // O terceiro parametro e o clique de MAO VAZIA (F13b): quem sabe que predio esta
  // naquele tile e este arquivo, que tem o estado — `input/` nao conhece GameState.
  /** F26b — so os soldados do JOGADOR entram no grupo: civil nao recebe ordem direta
   *  (§1), e o inimigo nao e do jogador. A lista vem do desenho (`jogo.unidadesNoPonto`),
   *  e o filtro, do estado. */
  function soldadosDoJogador(ids: readonly string[]): string[] {
    return ids.filter((id) => {
      const u = sessao.estado.unidades.porId[id];
      return u !== undefined && u.lado === ladoLocal && classeDaUnidade(u.tipo, gameData) === 'militar';
    });
  }

  const entrada = criarEntradaDoMapa(
    ferramenta,
    (comando) => {
      enviar(comando);
      // I-TELA-DESFAZER-RUA-E-OBRA: o arrasto do Desfazer tambem apaga as obras do jogador que ele toca
      if (comando.type === 'DemolishRoad') {
        for (const predio of obrasNoArrasto(sessao.estado, comando.tiles, gameData, ladoLocal)) enviar({ type: 'DemolishBuilding', predio });
      }
    },
    (tile) => {
      selecao.selecionar(visibilidade.pickBuilding(predioClicavel(sessao.estado, predioNoTile(sessao.estado, tile.gx, tile.gy), ladoLocal)));
    },
    {
      aoClicarVazio(tile, ponto, somar) {
        // I-COMBATE-PADRE-SEM-INVESTIDA: com o Converter armado, o clique escolhe o inimigo (fora dele, desarma)
        if (painelGrupo.mirandoConversao()) {
          const comandos = ordemDeConversao(sessao.estado, gameData, ladoLocal, soldadosDoJogador(selecaoMilitar.ids),
            ponto === null ? [] : jogo.unidadesNoPonto(ponto));
          for (const comando of comandos) enviar(comando);
          painelGrupo.desarmarConversao();
          return;
        }
        // soldado sob o pixel vence o predio do tile: e ele que o jogador mirou
        const [soldado] = ponto === null ? [] : soldadosDoJogador(jogo.unidadesNoPonto(ponto));
        if (soldado !== undefined) {
          selecao.limpar();
          if (somar) selecaoMilitar.somar([soldado]);
          else selecaoMilitar.definir(bandoDoSoldado(sessao.estado, soldado));
          return;
        }
        if (!somar) selecaoMilitar.limpar();
        // F-TELA-NEVOA: o predio inimigo fora da vista nao existe para o clique
        selecao.selecionar(visibilidade.pickBuilding(predioClicavel(sessao.estado, predioNoTile(sessao.estado, tile.gx, tile.gy), ladoLocal)));
      },
      aoCaixa(a, b, somar) {
        const soldados = soldadosDoJogador(jogo.unidadesNaCaixa(a, b));
        selecao.limpar();
        if (somar) selecaoMilitar.somar(soldados);
        else selecaoMilitar.definir(soldados);
      },
      aoOrdenar(tile, ponto, fim) {
        // unidade inimiga sob o ponteiro e ataque (C-TELA-04); predio de OUTRO lado tambem
        // (F26b); no resto e marcha (GDD §2.1). Quem decide e `ui/ordem-militar.ts`.
        // C-COMBATE-01c: o arrasto do direito da a direcao; as colunas sao as do painel
        const direcao = ponto === null ? null : direcaoDoArrasto(ponto, fim);
        const colunas = painelGrupo.colunas();
        const ordem = ordemDoBotaoDireito(
          sessao.estado, gameData, ladoLocal, soldadosDoJogador(selecaoMilitar.ids), tile,
          ponto === null ? [] : jogo.unidadesNoPonto(ponto),
          { ...(direcao === null ? {} : { direcao }), ...(colunas === null ? {} : { colunas }) },
        );
        for (const comando of ordem.comandos) enviar(comando);
        // C-TELA-02: a marca aparece no clique, mesmo pausado (retorno imediato, GDD §10)
        if (ordem.marcarDestino !== null) jogo.marcarDestino(ordem.marcarDestino);
      },
    },
  );

  // HUD e painel ANTES do jogo: o Phaser mede o pai no boot e o layout tem que
  // estar assentado (as dimensoes sao fixas no CSS, mas nao custa a ordem certa).
  const hud = montarHud();
  // I-TELA-BARRA-RAPIDA-DE-RECURSOS: o icone de cada categoria e o da mercadoria no manifesto, pela URL
  // que o bundler resolveu (a mesma composicao do menu, logo abaixo)
  const iconesDasMercadorias = (manifestoJson as unknown as { icones?: { mercadorias?: Readonly<Record<string, { arquivo?: string } | string>> } })
    .icones?.mercadorias ?? {};
  // I-TELA-RELOGIO-DO-SOL: o relogio das estacoes no canto superior direito
  const relogioDoSol = montarRelogioDoSol(gameData.clima.ciclo.length, gameData.tempo.tickMs);
  const barraRapida = montarBarraRapida(configDaBarraRapida as ConfigDaBarra, Object.fromEntries(Object.entries(gameData.economia.grupos).filter((par): par is [string, string[]] => Array.isArray(par[1]))), (mercadoria) => {
    const alternativa = depuracaoRegistrada()?.urlsDasMercadorias?.[mercadoria];
    if (alternativa !== undefined) return alternativa;
    const entrada = iconesDasMercadorias[mercadoria];
    return typeof entrada === 'object' && entrada.arquivo !== undefined ? urlsDeSprites[entrada.arquivo] ?? null : null;
  });
  const estatisticas = montarEstatisticas();
  // D-TRANSPORTE-02b — a aba Distribuicao emite `SetWareDistribution`
  const distribuicao = montarDistribuicao((comando) => {
    enviar(comando);
  });
  const aviso = montarAvisoDoTempo();
  // Os icones do menu: o trecho `icones` do manifesto mais as URLs que o bundler
  // resolveu. Juntados AQUI, na raiz de composicao, para `ui/` nao falar com o
  // bundler nem parsear caminho (CLAUDE.md §9: quem mapeia e o manifesto).
  const menu = montarMenuBuild(
    ferramenta,
    resolvedorDeIcones((manifestoJson as unknown as { icones?: IconesDoManifesto }).icones, urlsDeSprites, depuracaoRegistrada()?.iconesDePredio ?? {}),
  );
  // UM painel para todo predio (F16b). A fila da escola virou uma secao dele.
  const painel = montarPainelPredio(selecao, (comando) => {
    enviar(comando);
  }, gameData.economia.mercadorias, (tipo) => modosDoTipo(gameData.producao.receitas, tipo));

  // C-COMIDA-01d — o painel do grupo militar, com o Alimentar.
  const painelGrupo = montarPainelGrupo(selecaoMilitar, (comando) => {
    enviar(comando);
  }, soldadosDoJogador, gameData);
  // I-TELA-PREMIUM-PROTOTIPO: a barra de baixo da tropa, ligada por padrao desde a I-TELA-PREMIUM-LIGADO-POR-PADRAO (`?semPremium` desliga)
  const premium = visualPremium(window.location.search);
  document.body.classList.toggle('premium', premium);
  const barraDaTropa = premium ? montarBarraDaTropa(selecaoMilitar, soldadosDoJogador, gameData, urlsDeSprites) : null;
  // predio e grupo nao convivem (F26b): escolher predio pela aba solta o grupo aqui tambem
  selecao.aoMudar(() => {
    if (selecao.predio !== null) selecaoMilitar.limpar();
  });

  // F22 — o aviso de predio parado. Nao tem evento nem assinatura propria: e
  // derivado do estado, entao basta ser atualizado junto dos outros.
  const alertas = montarAlertas(ladoLocal);

  // C-IA-03c — o contador do peacetime, no quadro do minimapa. Derivado do estado.
  const contadorDePaz = montarContadorDePaz();

  // C-TELA-01 — por que a ordem militar nao andou (paz, cerca da paz), sobre o mapa.
  const avisoDeOrdem = montarAvisoDeOrdem(ladoLocal);

  // F34 — o aviso do fim da escaramuca. Derivado do estado, como os alertas.
  // I-TELA-MENU-DA-CAMPANHA: numa fase, o aviso traz o lugar e os botoes do que vem depois. A pagina
  // joga uma fase so (o mapa e da fase): seguir e recarregar com outro parametro.
  const faseDaPagina = estadoInicial.fase === undefined ? null : resumoDasFases().find((f) => f.id === estadoInicial.fase?.id) ?? null;
  const irPara = (busca: string): void => { window.location.assign(`${window.location.pathname}${busca}`); };
  const fimDePartida = faseDaPagina === null ? montarFimDePartida(null, null, ladoLocal) : montarFimDePartida(
    { numero: faseDaPagina.numero, local: faseDaPagina.local, proxima: proximaFase(faseDaPagina.id) },
    {
      aoProxima() { const proxima = proximaFase(faseDaPagina.id); if (proxima !== null) irPara(`?campanha=${proxima}`); },
      aoTentarDeNovo() { irPara(`?campanha=${faseDaPagina.id}`); },
      aoMenu() { irPara(''); },
    },
  );
  // I-TELA-MENU-DA-CAMPANHA: a linha do objetivo da fase (escondida fora da campanha)
  const objetivoDaFase = montarObjetivoDaFase((s) => objetivoEmTexto(s, gameData));

  // I-TELA-PARTIDA-GUIADA — a faixa de passos. Derivada do estado; a sim nao sabe dela.
  const faixaDePassos = guiada ? montarFaixaDePassos(gameData, ladoLocal) : null;

  // UI-barra-a (docs/propostas/barra-lateral-unica.md): a barra lateral unica.
  // Ela so escreve `data-corpo` no <body> — grade, painel ou opcoes no corpo da
  // aba —, e a area do canvas nao muda com isso. Nasce ANTES do jogo pelo mesmo
  // motivo do HUD: o Phaser mede o pai no boot.
  montarBarra(selecao, () => {
    ajuda.abrir();
  }, selecaoMilitar);

  // F-D2 — a navegacao da camera. Ligada aqui, com os outros ouvintes de
  // `input/`, e no `window` como eles. Os numeros vem de `data/terrain.json` pelo
  // funil `render/mapa.ts`: `input/` nao le `sim/data`.
  const navegacao = ligarNavegacao(window, configDoMapa.camera);

  // E-ENTREGA-BUILD: o progresso do loader vai para a tela de carregamento do `inicio.ts`
  const jogo = iniciarJogo(ferramenta, entrada, laco, navegacao, selecaoMilitar, (fracao) => {
    carregamento?.atualizar(fracao);
  }, createLayers, () => selecao.predio, visibilidade);
  // MIG-THREE-SALA-EM-REDE: numa sala, a tela abre na vila do lado DESTA maquina
  if (rede !== null) jogo.centrarCameraEm(centroInicialDaTela(sessao.estado, gameData, ladoLocal, true));

  // D-TELA-02 — o minimapa, depois da barra (ele toma o lugar do placeholder dela). O
  // terreno, o footprint e a camera chegam daqui: `ui/` nao le `sim/data` nem o funil.
  const minimapa = montarMinimapa({
    terreno: terrenoDeRender,
    tilePx: configDoMapa.tilePx,
    caixaDoPredio: caixaDeTipoNoMapa,
    vista: () => jogo.vistaDaCamera(),
    centrarEm: (tile) => jogo.centrarCameraEm(tile),
    nevoa: configDoMapa.nevoa,
    lado: ladoLocal,
  });

  // I-TELA-DICAS-NA-PRIMEIRA-VEZ — a dica de primeira vez. Derivada do estado; o que ja foi visto
  // e a chave das Opcoes moram no localStorage. Sem o `inicio.ts` (nunca, hoje), a gaveta e a mesma.
  const caixaDeDica = montarCaixaDeDica(gameData, dicas ?? criarDicasVivas(gavetaDoNavegador()), (tile) => {
    jogo.centrarCameraEm(tile);
  }, ladoLocal);

  function atualizar(s: GameState): void {
    // F-TELA-NEVOA: o predio inimigo que saiu da vista sai do painel (ele so existe a vista)
    if (selecao.predio !== null && predioClicavel(s, selecao.predio, ladoLocal) === null) selecao.selecionar(null);
    jogo.atualizar(s);
    // MIG-004-INT: after the mask's generation for THIS notification, drop a panel the mask no longer allows
    // BEFORE painel.atualizar (no information leak from a previously opened enemy building).
    if (selecao.predio !== null && visibilidade.pickBuilding(selecao.predio) === null) selecao.selecionar(null);
    minimapa.atualizar(s);
    hud.atualizar(s);
    barraRapida.atualizar(s);
    relogioDoSol.atualizar(s);
    estatisticas.atualizar(s);
    distribuicao.atualizar(s);
    menu.atualizar(s);
    painel.atualizar(s);
    painelGrupo.atualizar(s);
    barraDaTropa?.atualizar(s);
    alertas.atualizar(s);
    contadorDePaz.atualizar(s);
    avisoDeOrdem.atualizar(s);
    // C-TELA-02: destino que ninguem vai alcancar nao fica marcado
    if (recusaDaPaz(s.events) !== null) jogo.apagarDestino();
    fimDePartida.atualizar(s);
    objetivoDaFase.atualizar(s);
    // I-TELA-MENU-DA-CAMPANHA: a vitoria numa fase abre a seguinte no menu (o progresso, fora do save)
    if (s.fase !== undefined && s.partida?.fim === 'vitoria') gravarVitoria(gavetaDoNavegador(), s.fase.numero);
    faixaDePassos?.atualizar(s);
    caixaDeDica.atualizar(s);
    ajuda.atualizar(s);
    // C9: a partida acabou -> o laco para (e so outro save o reabre)
    acompanharFimDePartida(laco, s);
  }

  sessao.aoMudar(atualizar);

  // F23b — guardar e retomar a partida. A gaveta e o `localStorage`, injetado aqui
  // para o arquivo continuar testavel sem navegador. Retomar fecha o painel: o
  // predio aberto e da partida velha e pode nao existir na nova.
  // E-SAVE-GAVETAS: tres gavetas; a data e do relogio do navegador, aqui no laco externo.
  // Reuse the original save module and its original error UI even when accessing
  // localStorage itself throws (SecurityError, not merely a failed setItem).
  const indisponivel: Gaveta = {
    getItem() { throw new Error('Armazenamento indisponível neste navegador.'); },
    setItem() { throw new Error('Armazenamento indisponível neste navegador.'); },
  };
  const arquivo = criarArquivoDaPartida(sessao, gavetaDoNavegador() ?? indisponivel, gameData, () => new Date().toISOString());
  const painelDoArquivo = montarArquivo({
    aoSalvar(n) {
      painelDoArquivo.mostrar(arquivo.salvar(n));
    },
    aoCarregar(n) {
      // I-TELA-MENU-DA-CAMPANHA: save de outro mapa (uma fase, ou o sertao numa pagina de fase) pede
      // outra pagina: o `gameData` troca uma vez so, antes do `main.ts`
      const mapa = mapaDaGaveta(gavetaDoNavegador(), n);
      if (mapa !== null && mapa !== gameData.mapa.id) { irPara(`?gaveta=${n}`); return; }
      const resultado = arquivo.carregar(n);
      painelDoArquivo.mostrar(resultado);
    },
    aoEscaramuca() {
      // I-TELA-MENU-DA-CAMPANHA: numa pagina de fase o mapa e o da fase; a escaramuca pede a pagina dela
      if (faseDaPagina !== null) { irPara('?escaramuca'); return; }
      // C-IA-03c: a escaramuca do comeco, no lugar da partida em curso
      jogo.resetarOrientacao();
      sessao.substituir(criarEscaramuca(SEMENTE));
      selecao.selecionar(null);
      selecaoMilitar.limpar();
      painelDoArquivo.mostrar({ ok: true, acao: 'escaramuca', tick: 0 });
    },
    // I-TELA-PARTIDA-NAS-OPCOES: recomeca a mesma partida do zero (a fase, a escaramuca ou o jogo livre)
    aoReiniciar() { irPara(buscaDoReinicio(sessao.estado)); },
    ...(opcoesDeSom ? { aoOpcoesDeSom: () => { opcoesDeSom.abrir(); } } : {}),
    aoMenu() {
      // E-SAVE-GAVETAS: o menu inicial e a pagina sem parametro; o que nao foi guardado se perde
      window.location.assign(window.location.pathname);
    },
    gavetas: () => arquivo.gavetas(),
  });
  // I-ENTREGA-PLAYTEST — o relato: baixa um arquivo (nada sai pela rede) e o traz de volta.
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
      if (!leitura.ok) {
        secaoDoRelato.recado(temaDoRelato.recusado.replace('{motivo}', leitura.motivo), false);
        return;
      }
      sessao.substituir(leitura.estado);
      selecao.selecionar(null);
      selecaoMilitar.limpar();
      secaoDoRelato.recado(temaDoRelato.abriu.replace('{tick}', String(leitura.estado.tick)), true);
    },
  });

  // O painel abre NO CLIQUE, sem esperar o proximo tick: com o jogo pausado nao
  // viria nenhum, e o painel so apareceria quando o jogador retomasse.
  selecao.aoMudar(() => {
    painel.atualizar(sessao.estado);
  });
  atualizar(sessao.estado);
  aviso.atualizar(laco.pausado, laco.velocidade);

  /** A vista da camera em tiles, para o sino da Bodega. */
  function vistaEmTiles(): VistaEmTiles | null {
    const v = jogo.vistaDaCamera();
    if (v === null) return null;
    const t = configDoMapa.tilePx;
    return { x0: Math.floor(v.x / t), y0: Math.floor(v.y / t), x1: Math.floor((v.x + v.width) / t), y1: Math.floor((v.y + v.height) / t) };
  }

  // O relogio do navegador dirige o laco. Isto NAO e o `update()` da cena: o laco e do laco
  // externo, nao do render (CLAUDE.md §10).
  function quadro(agoraMs: number): void {
    laco.tique(agoraMs);
    ponteDeGravacao.tentar();
    const vista = vistaEmTiles();
    // H-TELA-SOM-DO-TRABALHO-NA-DISTANCIA: o som com lugar cai com a distancia ao centro da camera
    const centro = vista === null ? null : { gx: (vista.x0 + vista.x1) / 2, gy: (vista.y0 + vista.y1) / 2 };
    fundo.quadro(agoraMs, sessao.estado, vista);
    player?.atualizar();
    som.quadro(centro);
    trabalho.quadro(sessao.estado, centro);
    aviso.atualizar(laco.pausado, laco.velocidade);
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

  // E-TELA-MENU-INICIAL — HARNESS, como o `__cangaco` do render: o estado serializado, para o
  // roteiro comparar a escaramuca do menu com a do `?escaramuca` no tick 0. Nao usar em jogo.
  window.__mig = { enviar, estado: () => sessao.estado, substituir: (s) => sessao.substituir(s), laco };
  window.__cangacoPartida = {
    estadoSerializado: () => JSON.stringify(sessao.estado),
    mapa: () => ({ id: gameData.mapa.id, hash: gameData.mapa.hash }),
    terreno: (gx, gy) => gameData.mapa.legenda[gameData.mapa.linhas[gy]?.[gx] ?? ''] ?? null,
  };
  window.__cangacoSom = {
    contadores: () => ({ ...som.contadores(), fundo: fundo.contadores(), trabalho: trabalho.contadores() }),
    // I-TELA-TRILHA-SONORA: o que o elemento de cada faixa esta fazendo (tocando, tempo, volume)
    trilha: () => tocadorDaTrilha.inspecionar(),
  };

}
