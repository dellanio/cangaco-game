// K-TELA-ROTEIRO-DA-CAMPANHA — quem fala na tela: a caixa da abertura e do fecho (o jogo espera), a fala no canto (o jogo segue) e a
// lista do que ja foi dito. So escreve texto que recebe; quem decide a hora e a pagina.
import type { Fala, Personagem } from '../roteiro-da-campanha';

export interface TextosDasFalas {
  readonly continuar: string; readonly pular: string; readonly comecar: string; readonly fechar: string; readonly relerTitulo: string;
}
export interface OpcoesDasFalas {
  readonly textos: TextosDasFalas;
  readonly personagem: (id: string) => Personagem;
  /** O endereco do retrato, ou `null`: sem retrato a fala aparece so com o nome. */
  readonly retrato: (id: string) => string | null;
  readonly segundos: (f: Fala) => number;
}
export interface Falas {
  /** Mostra as falas uma a uma na caixa. `ultimo` e o botao da ultima; `aoFim` roda uma vez, ao terminar ou pular. */
  abrir(falas: readonly Fala[], ultimo: string, aoFim: () => void): void;
  /** Todas de uma vez, para reler. */
  reler(falas: readonly Fala[], aoFim: () => void): void;
  /** Poe na fila do canto. */
  noCanto(falas: readonly Fala[]): void;
  /** Tira a fala do canto e a fila dela. */
  calarCanto(): void;
  /** Uma vez por quadro. Com o jogo parado o tempo da fala nao corre. */
  tique(agoraMs: number, parado: boolean): void;
  readonly aberta: boolean;
  /** A partida mudou: some com tudo, sem chamar `aoFim`. */
  reiniciar(): void;
}

/** Um `<div class="fala">` com retrato, nome e texto. */
function desenharFala(o: OpcoesDasFalas, f: Fala): HTMLElement {
  const quem = o.personagem(f.quem);
  const caixa = document.createElement('div');
  caixa.className = 'fala';
  caixa.dataset.quem = f.quem;
  const url = quem.retrato === null ? null : o.retrato(quem.retrato);
  if (url !== null) {
    const img = document.createElement('img');
    img.src = url;
    img.alt = '';
    img.className = 'retrato';
    caixa.append(img);
  }
  const corpo = document.createElement('div');
  if (quem.nome !== '') {
    const nome = document.createElement('strong');
    nome.textContent = quem.nome;
    corpo.append(nome);
  }
  const texto = document.createElement('p');
  texto.textContent = f.texto;
  corpo.append(texto);
  caixa.append(corpo);
  return caixa;
}

export function montarFalas(o: OpcoesDasFalas, janela: Window = window): Falas {
  const documento = janela.document;
  const fundo = documento.createElement('section');
  fundo.id = 'falas';
  fundo.hidden = true;
  const caixa = documento.createElement('div');
  caixa.className = 'caixa';
  caixa.setAttribute('role', 'dialog');
  caixa.setAttribute('aria-modal', 'true');
  const conteudo = documento.createElement('div');
  conteudo.className = 'conteudo';
  conteudo.setAttribute('aria-live', 'polite');
  const botoes = documento.createElement('div');
  botoes.className = 'botoes';
  const pular = documento.createElement('button');
  pular.type = 'button';
  pular.dataset.acao = 'pular';
  pular.textContent = o.textos.pular;
  const seguir = documento.createElement('button');
  seguir.type = 'button';
  seguir.dataset.acao = 'continuar';
  botoes.append(pular, seguir);
  caixa.append(conteudo, botoes);
  fundo.append(caixa);
  const canto = documento.createElement('aside');
  canto.id = 'fala-no-canto';
  canto.setAttribute('role', 'status');
  canto.hidden = true;
  documento.body.append(fundo, canto);

  let falas: readonly Fala[] = [];
  let i = 0;
  let ultimo = '';
  let aoFim: (() => void) | null = null;
  let fila: Fala[] = [];
  let resta = 0;
  let antes: number | null = null;

  function mostrar(): void {
    const f = falas[i];
    if (f === undefined) { terminar(); return; }
    conteudo.replaceChildren(desenharFala(o, f));
    const naUltima = i === falas.length - 1;
    seguir.textContent = naUltima ? ultimo : o.textos.continuar;
    pular.hidden = naUltima;
    seguir.focus();
  }
  function fechar(): void {
    fundo.hidden = true;
    falas = [];
    aoFim = null;
    janela.removeEventListener('keydown', aoTeclar, true);
    janela.removeEventListener('keyup', segurar, true);
  }
  function terminar(): void {
    const fim = aoFim;
    fechar();
    fim?.();
  }
  /** O atalho do jogo nao pode agir atras da caixa; Enter e espaco seguem apertando o botao com foco (a acao e do navegador). */
  function segurar(e: Event): void { e.stopImmediatePropagation(); }
  function aoTeclar(e: KeyboardEvent): void {
    segurar(e);
    if (e.key === 'Escape') { e.preventDefault(); terminar(); return; }
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const visiveis = [pular, seguir].filter((b) => !b.hidden);
    visiveis[(visiveis.indexOf(documento.activeElement as HTMLButtonElement) + 1) % visiveis.length]?.focus();
  }
  function abrirCaixa(fim: () => void): void {
    fundo.hidden = false;
    aoFim = fim;
    janela.addEventListener('keydown', aoTeclar, true);
    janela.addEventListener('keyup', segurar, true);
  }
  seguir.addEventListener('click', () => { i += 1; if (i < falas.length) mostrar(); else terminar(); });
  pular.addEventListener('click', terminar);

  function proximaDoCanto(): void {
    const f = fila.shift();
    canto.hidden = f === undefined;
    if (f === undefined) { canto.replaceChildren(); return; }
    resta = o.segundos(f) * 1000;
    canto.replaceChildren(desenharFala(o, f));
  }

  function calarCanto(): void { fila = []; proximaDoCanto(); }

  return {
    abrir(novas, botaoFinal, fim) {
      if (aoFim !== null) fechar();
      if (novas.length === 0) { fim(); return; }
      falas = novas; i = 0; ultimo = botaoFinal;
      fundo.dataset.modo = 'fala';
      abrirCaixa(fim);
      mostrar();
    },
    reler(ditas, fim) {
      if (aoFim !== null) fechar();
      falas = []; i = 0;
      fundo.dataset.modo = 'reler';
      const titulo = documento.createElement('h2');
      titulo.textContent = o.textos.relerTitulo;
      const lista = documento.createElement('div');
      lista.className = 'lista';
      lista.append(...ditas.map((f) => desenharFala(o, f)));
      conteudo.replaceChildren(titulo, lista);
      abrirCaixa(fim);
      seguir.textContent = o.textos.fechar;
      pular.hidden = true;
      seguir.focus();
      // a ultima fala e a que o jogador quer rever
      lista.scrollTop = lista.scrollHeight;
    },
    noCanto(novas) {
      fila.push(...novas);
      if (canto.hidden) proximaDoCanto();
    },
    tique(agoraMs, parado) {
      const passou = antes === null ? 0 : agoraMs - antes;
      antes = agoraMs;
      if (canto.hidden || parado) return;
      resta -= passou;
      if (resta <= 0) proximaDoCanto();
    },
    get aberta() { return !fundo.hidden; },
    calarCanto,
    reiniciar() {
      if (aoFim !== null) fechar();
      calarCanto();
    },
  };
}
