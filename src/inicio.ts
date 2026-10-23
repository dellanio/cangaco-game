import { registrarPilotosDeUnidades } from './render/pilotos-de-unidades';
import { registrarPilotoDoLenhador } from './render/lenhador-piloto';
// A porta de entrada da pagina. So pergunta pelo WebGL (`render/webgl.ts`) e, com ele,
// carrega `main.ts`, que monta o jogo inteiro. Sem WebGL, `main.ts` nunca roda: nem o
// Phaser.Game, nem o HUD pela metade.
//
// E-TELA-MENU-INICIAL — sem parametro na URL, o menu vem antes: o `main.ts` (e com ele o
// Phaser) so e importado depois da escolha. Com parametro, o jogo direto, como antes
// (`escolha-da-partida.ts`).
import { iniciarSeHouverWebgl } from './render/webgl';
import { depuracaoDeUnidade, tiposDeDepuracao, chaveDoAtlas } from './render/animacao-de-unidade';
import { registrarDepuracao } from './render/registro-de-depuracao';
import { arteAntiga, pilotoPintado } from './render/piloto-pintado-regra';
import { atlasesPadrao, extrasPadrao, manifestoPadrao } from './render/camada-pintada-padrao';
import { abreNoMenu, escolhaDaUrl, estadoDaEscolha, estadoNovo, opcoesDeNivelNaTela, opcoesDePazNaTela } from './escolha-da-partida';
import type { EscolhaDaPartida } from './escolha-da-partida';
import { lerGavetas, lerUltimoSave } from './arquivo-da-partida';
import type { Gaveta } from './arquivo-da-partida';
import { montarMenuInicial } from './ui/menu-inicial';
import type { SituacaoDoSave } from './ui/menu-inicial';
import { montarAjuda } from './ui/ajuda';
import { gameData, usarDadosDaFase } from './sim/data';
import { dadosDaSala, MAPAS_DE_SALA, mapaDeSala } from './sim/mapas-de-sala';
import { ID_DO_MAPA_EM_REDE } from './sim/cenario';
import { dadosDaFase } from './sim/fase';
import { lerProgresso, resumoDasFases } from './campanha';
import { montarCarregamento } from './ui/carregamento';
import type { Ajuda } from './ui/ajuda';
import { montarOpcoesDeSom } from './ui/opcoes-de-som';
import type { OpcoesDeSom } from './ui/opcoes-de-som';
import { criarPreferenciasVivas } from './preferencias-de-som';
import type { PreferenciasVivas, VolumePadrao } from './preferencias-de-som';
import { criarDicasVivas } from './preferencias-de-dicas';
import type { DicasVivas } from './preferencias-de-dicas';
import tabelaDeSom from '../data/som.json';
import { codigoDaSalaNoCaminho, enderecoDoServidor, pedeSalaNova } from './sala-na-url';
import { criarCanal } from './rede/transporte-ws';
import type { Canal } from './rede/transporte-ws';
import { criarClienteDeSala } from './rede/cliente-de-sala';
import { montarPartidaDaSala, montarPartidaRetomada } from './rede/partida-da-sala';
import { montarSaguao } from './ui/saguao';
import type { Saguao } from './ui/saguao';
import type { DaSalaParaCliente } from './rede/protocolo-da-sala';

/** O `localStorage`, ou `null` quando o navegador o bloqueia (o acesso pode lancar). */
function gavetaDoNavegador(): Gaveta | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** H-TELA-OPCOES-E-VOLUME — o volume do jogador e a caixa que o muda, uma vez por pagina: o menu
 *  e o jogo usam os mesmos. */
let som: { readonly preferencias: PreferenciasVivas; readonly opcoes: OpcoesDeSom; readonly dicas: DicasVivas } | null = null;
function somDaPagina(): { readonly preferencias: PreferenciasVivas; readonly opcoes: OpcoesDeSom; readonly dicas: DicasVivas } {
  if (som !== null) return som;
  const preferencias = criarPreferenciasVivas(gavetaDoNavegador(), tabelaDeSom.volumePadrao as VolumePadrao);
  // I-TELA-DICAS-NA-PRIMEIRA-VEZ: a chave das dicas mora na mesma caixa de Opcoes
  const dicas = criarDicasVivas(gavetaDoNavegador());
  som = {
    preferencias,
    dicas,
    opcoes: montarOpcoesDeSom(preferencias.atual, (p) => { preferencias.mudar(p); }, { ligadas: dicas.atual.ligadas, aoMudar: (l) => { dicas.ligar(l); } }, () => preferencias.atual),
  };
  return som;
}

/** Carrega o jogo com a partida escolhida. A ajuda do menu, se ja nasceu, segue para o jogo. */
async function jogar(escolha: EscolhaDaPartida, ajuda: Ajuda | null): Promise<void> {
  const gaveta = gavetaDoNavegador();
  const partida = estadoDaEscolha(escolha, gaveta);
  // o menu so oferece o save que abre; se ele sumiu entre o menu e o clique, o jogo livre
  let estado = partida.ok ? partida.estado : estadoNovo({ modo: 'livre' });
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('unidadesPiloto') === '1') {
    const nome = new URLSearchParams(window.location.search).get('cenarioUnidades');
    if (nome && ['pescador-oficio-so', 'pescador-andar-l', 'pescador-andar-o', 'roceiro-colher-s', 'roceiro-andar-l', 'roceiro-andar-o', 'cabra-combate-s', 'cabra-andar-s', 'cabra-andar-l', 'cabra-andar-o', 'pedreiro-morte-s', 'pedreiro-morte-l', 'pedreiro-morte-se', 'pedreiro-morte-o', 'pedreiro-morte-so', 'pedreiro-morte-n', 'pedreiro-oficio', 'pedreiro-oficio-s', 'pedreiro-oficio-se', 'pedreiro-oficio-ne', 'pedreiro-oficio-n', 'pedreiro-andar-n', 'pedreiro-andar', 'pedreiro-andar-oeste', 'lenhador-oficio', 'lenhador-andar'].includes(nome)) {
      const resposta = await fetch('/test-output/ciclos-oito-' + nome + '.save.txt');
      if (!resposta.ok) throw new Error('Cenário de prévia ausente: ' + nome);
      estado = (await import('./sim/save')).carregar(await resposta.text());
    }
  }
  // I-TELA-MENU-DA-CAMPANHA: a partida de campanha (nova ou carregada) troca o mapa da pagina ANTES
  // do `main.ts`, para o render e a UI ja nascerem lendo o da fase
  if (estado.fase !== undefined) usarDadosDaFase(estado.fase.id, dadosDaFase(estado.fase.id));
  // E-ENTREGA-BUILD: a tela de carregamento nasce antes de o `main.ts` (e o Phaser) chegar
  const carregamento = montarCarregamento();
  const modulo = await import('./main');
  const { preferencias, opcoes, dicas } = somDaPagina();
  opcoes.fechar();
  modulo.iniciarPartida(estado, ajuda, carregamento, preferencias, opcoes, escolha.modo === 'guiada', dicas);
}

/** J-TELA-SALA-POR-LINK — o nome do jogador, lembrado entre as visitas. */
const CHAVE_DO_NOME = 'jogador:nome';

/**
 * J-TELA-SALA-POR-LINK — o saguao de uma sala (`codigo` do link, ou `null` para criar uma) e, no `inicio` do servidor,
 * a partida em rede. Resolve quando a partida carregou.
 */
function abrirSala(codigo: string | null, ajuda: Ajuda | null = null): Promise<void> {
  return new Promise((pronto) => {
    // o `localStorage` inteiro (a `Gaveta` do arquivo da partida nao tem `removeItem`); bloqueado, fica sem token
    let gaveta: Storage | null = null;
    try { gaveta = window.localStorage; } catch { gaveta = null; }
    const socket = new WebSocket(enderecoDoServidor(window.location));
    const canal: Canal = criarCanal(socket);
    const cliente = criarClienteDeSala(canal, gaveta);
    socket.addEventListener('open', () => { cliente.aberto(); });
    socket.addEventListener('error', () => { canal.fechar(); });
    let saguao: Saguao | null = null;
    saguao = montarSaguao(cliente, {
      codigoDoLink: codigo,
      velocidades: gameData.tempo.velocidadeDeJogo.opcoes,
      mapas: [{ id: ID_DO_MAPA_EM_REDE, vagas: 2 }, ...MAPAS_DE_SALA.map((m) => ({ id: m.id, vagas: m.maxJogadores }))],
      nomeSalvo: () => { try { return gaveta?.getItem(CHAVE_DO_NOME) ?? null; } catch { return null; } },
      guardarNome: (nome) => { try { gaveta?.setItem(CHAVE_DO_NOME, nome); } catch { /* sem gaveta: pergunta de novo da proxima vez */ } },
      linkDaSala: (c) => `${window.location.origin}/sala/${c}`,
      copiar: (texto) => navigator.clipboard.writeText(texto),
      aoVoltarAoMenu: () => { canal.fechar(); window.location.assign('/?menu'); },
      aoCriarOutra: () => { canal.fechar(); window.location.assign('/?sala=nova'); },
    });
    let comecou = false;
    cliente.aoMudar((s) => {
      const entrada = s.inicio ?? s.retomada;
      if (s.fase !== 'partida' || entrada === null || comecou) return;
      comecou = true;
      saguao?.fechar();
      void jogarEmSala(entrada, canal, ajuda).then(pronto);
    });
  });
}

async function jogarEmSala(entrada: Extract<DaSalaParaCliente, { t: 'inicio' | 'retomar' }>, canal: Canal, ajuda: Ajuda | null): Promise<void> {
  // um mapa de data/salas/ troca o `gameData` UMA vez, antes do `main.ts` (como a fase da campanha): o render e a UI nascem lendo o mapa dele
  const mapaDaPartida = entrada.t === 'retomar' ? entrada.inicio.mapa : entrada.mapa;
  if (mapaDeSala(mapaDaPartida) !== undefined) usarDadosDaFase(mapaDaPartida, dadosDaSala(mapaDaPartida));
  // a sessao nasce ANTES do import do jogo: o que o servidor mandar depois do `inicio` o canal guarda
  const partida = entrada.t === 'retomar' ? montarPartidaRetomada(entrada, canal) : montarPartidaDaSala(entrada, canal);
  // J-SAVE-VOLTAR-PARA-A-PARTIDA: quem volta roda os turnos pendentes (sem desenhar) antes de a tela entrar no ritmo
  if (entrada.t === 'retomar') await partida.alcancar();
  const carregamento = montarCarregamento();
  const modulo = await import('./main');
  const { preferencias, opcoes, dicas } = somDaPagina();
  opcoes.fechar();
  modulo.iniciarPartida(partida.estadoInicial, ajuda, carregamento, preferencias, opcoes, false, dicas, partida);
}

function situacaoDoSave(): SituacaoDoSave {
  const leitura = lerUltimoSave(gavetaDoNavegador());
  return leitura.ok ? { pronto: true, tick: leitura.estado.tick } : { pronto: false, causa: leitura.causa, detalhe: leitura.detalhe };
}

function abrirMenu(): Promise<void> {
  return new Promise((pronto) => {
    let ajuda: Ajuda | null = null;
    function aoTeclar(evento: KeyboardEvent): void {
      if (evento.key === 'Escape' && ajuda?.fechar() === true) evento.preventDefault();
    }
    window.addEventListener('keydown', aoTeclar);
    const menu = montarMenuInicial(situacaoDoSave(), lerGavetas(gavetaDoNavegador()), opcoesDePazNaTela(), opcoesDeNivelNaTela(), (escolha) => {
      window.removeEventListener('keydown', aoTeclar);
      ajuda?.fechar();
      menu.fechar();
      void jogar(escolha, ajuda).then(pronto);
    }, () => {
      ajuda ??= montarAjuda(gameData);
      ajuda.alternar();
    }, () => {
      somDaPagina().opcoes.abrir();
    }, { fases: resumoDasFases(), vencidas: lerProgresso(gavetaDoNavegador()) }, () => {
      window.removeEventListener('keydown', aoTeclar);
      ajuda?.fechar();
      menu.fechar();
      void abrirSala(null, ajuda).then(pronto);
    });
  });
}

// E-ENTREGA-BUILD: a depuracao e a vitrine sao do dev server. No `npm run build` o `DEV` e falso,
// os dois `import()` saem como codigo morto, e as paginas de depuracao nao entram no `dist/`.
void iniciarSeHouverWebgl(document, async () => {
  // I-TELA-VISUAL-PINTADO-PADRAO: o conjunto pintado vale sem parametro de URL e no build. O bloco DEV abaixo,
  // com `?arte=pintada&depuracao=`, continua trocando por ele o piloto completo (29 unidades, previa).
  if (!arteAntiga(window.location.search)) registrarDepuracao({ manifesto: manifestoPadrao, ...extrasPadrao, atlas: atlasesPadrao[0]!, atlases: atlasesPadrao });
  if (import.meta.env.DEV && depuracaoDeUnidade(window.location.search)) {
    const modulo = pilotoPintado(window.location.search)
      ? await import('./render/civis-pintados-piloto')
      : await import('./render/depuracao-de-unidade');
    const tipos = tiposDeDepuracao(window.location.search);
    let extras = 'extras' in modulo && typeof modulo.extras === 'object' && modulo.extras !== null ? modulo.extras : {};
    if (pilotoPintado(window.location.search) && new URLSearchParams(window.location.search).get('previaCorrecoes') === '1') {
      extras = (await import('./render/previa-correcoes-pintadas-piloto')).comPrevia(extras);
    }
    registrarDepuracao({ manifesto: { ...modulo.manifestoDeDepuracao,
      assets: modulo.manifestoDeDepuracao.assets.filter((a) => tipos.includes(a.id)) },
      ...extras,
      atlas: modulo.atlasDeDepuracao,
      atlases: modulo.atlasesDeDepuracao.filter((a) => tipos.some((id) => a.chave === chaveDoAtlas(id))),
    });
  }
  if (import.meta.env.DEV && tiposDeDepuracao(window.location.search).includes(new URLSearchParams(window.location.search).get('vitrine') ?? '')) {
    return import('./render/vitrine-serf');
  }
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('unidadesPiloto') === '1') {
    const previa = await import('./render/pilotos-de-unidades-fontes');
    let lista = previa.pilotos;
    const cabraAtivo = new URLSearchParams(window.location.search).get('cabraPintado') === '1';
    const pescadorAtivo = new URLSearchParams(window.location.search).get('pescadorPintado') === '1';
    const roceiroAtivo = new URLSearchParams(window.location.search).get('roceiroPintado') === '1';
    if (new URLSearchParams(window.location.search).get('pedreiroPixelPintado') === '1') {
      const pedreiro = await import('./render/pedreiro-pixel-pintado-piloto');
      lista = pedreiro.comPedreiroPixelPintado(lista, window.location.search);
      if (!cabraAtivo && !roceiroAtivo && !pescadorAtivo) pedreiro.mostrarEstadoDaPrevia();
    } else if (!cabraAtivo && !roceiroAtivo && !pescadorAtivo) previa.mostrarEstadoDaPrevia();
    if (cabraAtivo) {
      const cabra = await import('./render/cabra-pintado-piloto');
      lista = cabra.comCabraPintado(lista, window.location.search);
      if (!roceiroAtivo && !pescadorAtivo) cabra.mostrarEstadoDaPrevia();
    }
    if (roceiroAtivo) {
      const roceiro = await import('./render/roceiro-pintado-piloto');
      lista = roceiro.comRoceiroPintado(lista, window.location.search);
      if (!pescadorAtivo) roceiro.mostrarEstadoDaPrevia();
    }
    if (pescadorAtivo) {
      const pescador = await import('./render/pescador-pintado-piloto');
      lista = pescador.comPescadorPintado(lista, window.location.search);
      pescador.mostrarEstadoDaPrevia();
    }
    registrarPilotosDeUnidades(lista);
  }
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('lenhadorPiloto') === '1'
    && new URLSearchParams(window.location.search).get('unidadesPiloto') !== '1') {
    registrarPilotoDoLenhador((await import('./render/lenhador-piloto-fontes')).piloto);
  }
  // J-TELA-SALA-POR-LINK: /sala/<CODIGO> abre direto no saguao dessa sala; ?sala=nova, no pedido de nome para criar uma
  const codigoDaSala = codigoDaSalaNoCaminho(window.location.pathname);
  if (codigoDaSala !== null) return abrirSala(codigoDaSala);
  if (pedeSalaNova(window.location.search)) return abrirSala(null);
  if (abreNoMenu(window.location.search)) return abrirMenu();
  return jogar(escolhaDaUrl(window.location.search), null);
});
