// K-TELA-SERTAO-PAGINA — a porta de entrada do sertao novo: menu, URL ou sala, e so entao a partida (`partida.ts`, carregada
// depois da escolha). As regras de escolha, de sala e de save sao as mesmas das outras paginas.
import './interface/pele.css';
import './interface/gibao.css';
import { arrumarMenu, encherTrilhos } from './interface/arrumacao';
import { iniciarSeHouverWebgl } from '../../render/webgl';
import { abreNoMenu, escolhaDaUrl, estadoDaEscolha, estadoNovo, opcoesDeNivelNaTela, opcoesDePazNaTela } from '../../escolha-da-partida';
import type { EscolhaDaPartida } from '../../escolha-da-partida';
import { lerGavetas, lerUltimoSave } from '../../arquivo-da-partida';
import type { Gaveta } from '../../arquivo-da-partida';
import { montarMenuInicial } from '../../ui/menu-inicial';
import type { SituacaoDoSave } from '../../ui/menu-inicial';
import { montarAjuda } from '../../ui/ajuda';
import { pedirFonteDoTitulo } from '../../ui/fonte-do-titulo';
import { gameData, usarDadosDaFase } from '../../sim/data';
import { dadosDaSala, MAPAS_DE_SALA, mapaDeSala } from '../../sim/mapas-de-sala';
import { ID_DO_MAPA_EM_REDE } from '../../sim/cenario';
import { dadosDaFase } from '../../sim/fase';
import { lerProgresso, resumoDasFases } from '../../campanha';
import { montarCarregamento } from '../../ui/carregamento';
import { criarPerfilVivo } from './nucleo/perfil';
import type { PerfilVivo } from './nucleo/perfil';
import { montarMovimento, montarQualidade } from './interface/qualidade';
import type { Acervo } from './acervo';
import type { Ajuda } from '../../ui/ajuda';
import { montarOpcoesDeSom } from '../../ui/opcoes-de-som';
import type { OpcoesDeSom } from '../../ui/opcoes-de-som';
import { criarPreferenciasVivas } from '../../preferencias-de-som';
import type { PreferenciasVivas, VolumePadrao } from '../../preferencias-de-som';
import { criarDicasVivas } from '../../preferencias-de-dicas';
import type { DicasVivas } from '../../preferencias-de-dicas';
import tabelaDeSom from '../../../data/som.json';
import { conviteNaBusca, enderecoDoServidor, enderecosDaSala, pedeSalaNova } from '../../sala-na-url';
import { criarCanal } from '../../rede/transporte-ws';
import type { Canal } from '../../rede/transporte-ws';
import { criarClienteDeSala } from '../../rede/cliente-de-sala';
import { montarPartidaDaSala, montarPartidaRetomada } from '../../rede/partida-da-sala';
import { montarSaguao } from '../../ui/saguao';
import type { Saguao } from '../../ui/saguao';
import type { DaSalaParaCliente } from '../../rede/protocolo-da-sala';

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
interface Preferencias { readonly preferencias: PreferenciasVivas; readonly opcoes: OpcoesDeSom; readonly dicas: DicasVivas; readonly perfil: PerfilVivo }
let som: Preferencias | null = null;
function somDaPagina(): Preferencias {
  if (som !== null) return som;
  const preferencias = criarPreferenciasVivas(gavetaDoNavegador(), tabelaDeSom.volumePadrao as VolumePadrao);
  // I-TELA-DICAS-NA-PRIMEIRA-VEZ: a chave das dicas mora na mesma caixa de Opcoes
  const dicas = criarDicasVivas(gavetaDoNavegador());
  const perfil = criarPerfilVivo(gavetaDoNavegador(), window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  som = {
    preferencias,
    dicas,
    perfil,
    opcoes: montarOpcoesDeSom(preferencias.atual, (p) => { preferencias.mudar(p); }, { ligadas: dicas.atual.ligadas, aoMudar: (l) => { dicas.ligar(l); } }, () => preferencias.atual, [montarQualidade(perfil), montarMovimento(perfil)]),
  };
  return som;
}

/** A tela de carregamento passa a dizer o que faltou: o jogador nao fica olhando uma barra parada. */
function mostrarFalha(erro: unknown): void {
  const texto = document.querySelector<HTMLElement>('#carregamento .texto');
  if (texto !== null) texto.textContent = `Não foi possível abrir o jogo: ${erro instanceof Error ? erro.message : String(erro)}`;
}

/** Os modelos e as texturas. Se faltar um, a tela de carregamento diz qual, em vez de abrir uma vila pela metade. */
async function abrirAcervo(): Promise<Acervo> {
  const { carregarAcervo } = await import('./acervo');
  try { return await carregarAcervo(); } catch (erro) { mostrarFalha(erro); throw erro; }
}

/** Carrega o jogo com a partida escolhida. A ajuda do menu, se ja nasceu, segue para o jogo. */
async function jogar(escolha: EscolhaDaPartida, ajuda: Ajuda | null): Promise<void> {
  const gaveta = gavetaDoNavegador();
  const partida = estadoDaEscolha(escolha, gaveta);
  // o menu so oferece o save que abre; se ele sumiu entre o menu e o clique, o jogo livre
  let estado = partida.ok ? partida.estado : estadoNovo({ modo: 'livre' });
  // a cena de prova do piloto: regras e comandos de verdade, montada so quando a URL pede
  const busca = new URLSearchParams(location.search);
  // `?recorte&semente=N`: a segunda situacao de controle das rodadas de arte usa outro sorteio. `&lado=1`: a cena pelos olhos do outro bando
  const ladoDaProva = busca.has('recorte') && busca.get('lado') === '1' ? 1 : 0;
  if (busca.has('recorte')) estado = (await import('./recorte')).criarRecorte(Number(busca.get('semente') ?? gameData.economia.estadoInicial.semente), ladoDaProva);
  // I-TELA-MENU-DA-CAMPANHA: a partida de campanha (nova ou carregada) troca o mapa da pagina ANTES
  // do `main.ts`, para o render e a UI ja nascerem lendo o da fase
  if (estado.fase !== undefined) usarDadosDaFase(estado.fase.id, dadosDaFase(estado.fase.id));
  // a volta a Pianco, depois da fase 10: o mapa da fase 1 com a vila de pe
  const desfecho = busca.has('desfecho') ? await import('./desfecho') : null;
  if (desfecho !== null) {
    usarDadosDaFase(desfecho.FASE_DO_DESFECHO, dadosDaFase(desfecho.FASE_DO_DESFECHO));
    estado = desfecho.criarDesfecho(gameData);
  }
  // E-ENTREGA-BUILD: a tela de carregamento nasce antes de o `main.ts` (e o Phaser) chegar
  const carregamento = montarCarregamento();
  const [modulo, acervo] = await Promise.all([import('./partida'), abrirAcervo()]);
  const { preferencias, opcoes, dicas, perfil } = somDaPagina();
  opcoes.fechar();
  modulo.iniciarPartida({ acervo, estadoInicial: estado, ajuda, carregamento, preferenciasDeSom: preferencias, opcoesDeSom: opcoes, guiada: escolha.modo === 'guiada', dicas, ladoLocal: ladoDaProva, perfil, desfecho: desfecho !== null });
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
    // MIG-THREE-SALA-EM-REDE: o convite, o menu e a outra sala continuam nesta pagina (`/` e `/sala/<CODIGO>` sao do 2D)
    const enderecos = enderecosDaSala(window.location);
    saguao = montarSaguao(cliente, {
      codigoDoLink: codigo,
      velocidades: gameData.tempo.velocidadeDeJogo.opcoes,
      mapas: [{ id: ID_DO_MAPA_EM_REDE, vagas: 2 }, ...MAPAS_DE_SALA.map((m) => ({ id: m.id, vagas: m.maxJogadores }))],
      nomeSalvo: () => { try { return gaveta?.getItem(CHAVE_DO_NOME) ?? null; } catch { return null; } },
      guardarNome: (nome) => { try { gaveta?.setItem(CHAVE_DO_NOME, nome); } catch { /* sem gaveta: pergunta de novo da proxima vez */ } },
      linkDaSala: (c) => enderecos.convite(c),
      copiar: (texto) => navigator.clipboard.writeText(texto),
      aoVoltarAoMenu: () => { canal.fechar(); window.location.assign(enderecos.menu); },
      aoCriarOutra: () => { canal.fechar(); window.location.assign(enderecos.novaSala); },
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
  const [modulo, acervo] = await Promise.all([import('./partida'), abrirAcervo()]);
  const { preferencias, opcoes, dicas, perfil } = somDaPagina();
  opcoes.fechar();
  modulo.iniciarPartida({ acervo, estadoInicial: partida.estadoInicial, ajuda, carregamento, preferenciasDeSom: preferencias, opcoesDeSom: opcoes, dicas, perfil, rede: partida });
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
    arrumarMenu();
  });
}

pedirFonteDoTitulo(document, window);
encherTrilhos();

void iniciarSeHouverWebgl(document, async () => {
  // ?entrar=<CODIGO> abre direto no saguao dessa sala; ?sala=nova, no pedido de nome para criar uma
  const codigoDaSala = conviteNaBusca(window.location.search);
  if (codigoDaSala !== null) return abrirSala(codigoDaSala);
  if (pedeSalaNova(window.location.search)) return abrirSala(null);
  if (abreNoMenu(window.location.search)) return abrirMenu();
  return jogar(escolhaDaUrl(window.location.search), null);
});
