// K-TELA-HUD-GIBAO — o que a HUD de gibao acrescenta as partes de `src/ui/`: a placa do nome, os botoes do tempo, a mesa que se recolhe, o preco no
// cartao da construcao e a tropa por tipo. So le o estado e escreve DOM; o desenho de cada peca e da folha `gibao.css`. So `index.html` usa.
import temaSertao from '../../../../data/theme-sertao.json';
import type { SelecaoMilitar } from '../../../input/selecao-militar';
import type { GameData } from '../../../sim/data/types';
import type { GameState } from '../../../sim/state';
import { hpMaximoDoTipo } from '../../../sim/vida';
import { nomeDaTropa } from '../../../ui/painel-grupo';
import type { Coberto } from '../visao/camera';
import { arrumarObjetivos, arrumarPainelDaCasa, marcarZerados } from './arrumacao';
import { iconeDoRecurso } from './icones';

const textos = temaSertao.hudGibao;
const criar = <K extends keyof HTMLElementTagNameMap>(tipo: K, classe: string, texto = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tipo);
  if (classe !== '') e.className = classe;
  if (texto !== '') e.textContent = texto;
  return e;
};

export interface Beiras { readonly cima: number; readonly direita: number; readonly baixo: number; readonly esquerda: number }
/** Quanto cada beira da janela tem coberto pelas ilhas que encostam nela. Pura: recebe os retangulos ja medidos. */
export function cobertoPelaHud(
  janela: { readonly largura: number; readonly altura: number },
  ilhas: { readonly [k in keyof Beiras]: readonly { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }[] },
): Coberto {
  const maior = (l: readonly number[]): number => Math.max(0, ...l);
  return {
    cima: maior(ilhas.cima.map((r) => r.bottom)), esquerda: maior(ilhas.esquerda.map((r) => r.right)),
    baixo: maior(ilhas.baixo.map((r) => janela.altura - r.top)), direita: maior(ilhas.direita.map((r) => janela.largura - r.left)),
  };
}

export interface GenteDoTipo { readonly tipo: string; readonly homens: number; readonly vida: number }
/** A tropa escolhida, um cartao por tipo, na ordem em que os tipos aparecem; `vida` e a media, de 0 a 1. */
export function tropaPorTipo(s: GameState, ids: readonly string[], dados: GameData): GenteDoTipo[] {
  const soma = new Map<string, { homens: number; vida: number }>();
  for (const id of ids) {
    const u = s.unidades.porId[id];
    if (u === undefined) continue;
    const maximo = hpMaximoDoTipo(u.tipo, dados);
    const t = soma.get(u.tipo) ?? { homens: 0, vida: 0 };
    soma.set(u.tipo, { homens: t.homens + 1, vida: t.vida + (maximo === null || maximo <= 0 || u.hp === undefined ? 1 : Math.max(0, Math.min(1, u.hp / maximo))) });
  }
  return [...soma].map(([tipo, t]) => ({ tipo, homens: t.homens, vida: t.vida / t.homens }));
}

/** A cor do enchimento: verde, ambar da metade para baixo, vermelho no fim. */
export const corDaVida = (vida: number): 'verde' | 'ambar' | 'vermelho' => (vida > 0.5 ? 'verde' : vida > 0.25 ? 'ambar' : 'vermelho');

/** O relogio que os botoes comandam: o laco, ou a mesa de uma sala. */
export interface RelogioDaHud {
  readonly pausado: () => boolean;
  readonly velocidade: () => number;
  readonly velocidades: readonly number[];
  alternarPausa(): void;
  /** `null` numa sala: a velocidade e a do dono. */
  readonly irPara: ((velocidade: number) => void) | null;
}

export interface HudGibao {
  recolherMesa(): void;
  atualizar(s: GameState): void;
  /** A cada quadro: o relogio muda sem passo da simulacao. */
  tempo(): void;
}

/** O letreiro no alto e, no lugar dele, o nome que o tema da ao jogo. */
function montarPlaca(): void {
  const logo = document.getElementById('logo');
  logo?.append(criar('b', 'nome', temaSertao.menuInicial.titulo), criar('small', 'lema', textos.lema));
}

function montarTempo(relogio: RelogioDaHud): () => void {
  const barra = document.getElementById('barra');
  if (barra === null) throw new Error('hud-gibao: a pagina nao tem #barra');
  const caixa = criar('div', '');
  caixa.id = 'tempo';
  caixa.setAttribute('role', 'group');
  caixa.setAttribute('aria-label', textos.tempo);
  const pausa = criar('button', 'quadro', '');
  pausa.type = 'button';
  pausa.dataset.tempo = 'pausa';
  pausa.append(criar('i', 'pausa'));
  pausa.addEventListener('click', () => { relogio.alternarPausa(); atualizar(); pausa.blur(); });
  const velocidades = relogio.velocidades.map((v) => {
    const b = criar('button', 'quadro', `${String(v)}×`);
    b.type = 'button';
    b.dataset.tempo = String(v);
    b.title = textos.velocidade.replace('{n}', String(v));
    b.setAttribute('aria-label', b.title);
    b.disabled = relogio.irPara === null;
    b.addEventListener('click', () => { relogio.irPara?.(v); atualizar(); b.blur(); });
    return { v, b };
  });
  caixa.append(pausa, ...velocidades.map((x) => x.b));
  document.getElementById('minimapa')?.before(caixa);
  let visto = '';
  // Ler o relógio no clique e também a cada quadro para mudanças pelo teclado.
  function atualizar(): void {
    const agora = `${String(relogio.pausado())}|${String(relogio.velocidade())}`;
    if (agora === visto) return;
    visto = agora;
    const parado = relogio.pausado();
    pausa.setAttribute('aria-pressed', String(parado));
    pausa.title = parado ? textos.retomar : textos.pausar;
    pausa.setAttribute('aria-label', pausa.title);
    for (const { v, b } of velocidades) b.setAttribute('aria-pressed', String(v === relogio.velocidade()));
  }
  return atualizar;
}

/** Quanto dura a entrada de uma peca, em ms: curta, e so por cima do que ja responde ao clique. */
const ENTRA = 180;
/** A peca sobe e acende no lugar dela. Com movimento reduzido no sistema, ja aparece pronta. */
function entrar(peca: Element | null, sobe: number): void {
  if (peca === null || typeof peca.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // `translate` a parte: o `transform` da peca e o lugar dela
  peca.animate({ translate: [`0 ${String(sobe)}px`, '0 0'], opacity: [0.35, 1] }, { duration: ENTRA, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' });
}

/** Quanto dura a saida, em ms: mais curta que a entrada, quem fecha ja quer o campo. */
const SAI = 130;
function sair(peca: Element, desce: number): Animation | null {
  if (typeof peca.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  return peca.animate({ translate: ['0 0', `0 ${String(desce)}px`], opacity: [1, 0] }, { duration: SAI, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' });
}

/** A mesa se recolhe pelo botao; escolher aba, casa ou tropa a abre de novo. Devolve quem a abre e a recolhe. */
function montarMesa(aoMudar: () => void): (aberta: boolean) => void {
  const corpo = document.getElementById('corpo-aba');
  const abas = document.getElementById('abas');
  if (corpo === null || abas === null) throw new Error('hud-gibao: a pagina nao tem a mesa');
  const botao = criar('button', 'recolher');
  botao.type = 'button';
  botao.id = 'recolher-mesa';
  let saida: Animation | null = null;
  const pararDeSair = (): void => { saida = null; document.body.removeAttribute('data-mesa-saindo'); };
  const mostrar = (aberta: boolean): void => {
    const mudou = document.body.hasAttribute('data-mesa-recolhida') === aberta;
    document.body.toggleAttribute('data-mesa-recolhida', !aberta);
    if (mudou) {
      const vinha = saida; pararDeSair(); vinha?.cancel();
      const vai = aberta ? null : sair(corpo, 34);
      if (vai === null) entrar(corpo, aberta ? 34 : 14);
      else {
        // recolhida para a regra desde o clique; o desenho dela ainda desce, e so depois o botao pequeno entra
        saida = vai;
        document.body.setAttribute('data-mesa-saindo', '');
        vai.onfinish = () => { if (saida !== vai) return; pararDeSair(); entrar(corpo, 14); aoMudar(); };
      }
    }
    botao.title = aberta ? textos.recolher : textos.abrir;
    botao.setAttribute('aria-label', botao.title);
    botao.setAttribute('aria-expanded', String(aberta));
    aoMudar();
  };
  botao.addEventListener('click', () => { mostrar(document.body.hasAttribute('data-mesa-recolhida')); botao.blur(); });
  corpo.append(botao);
  abas.addEventListener('click', () => { mostrar(true); });
  // trocar de grupo de construcao: so as cartas entram, a moldura fica
  corpo.addEventListener('click', (e) => {
    if ((e.target as Element).closest('.subaba') !== null) entrar([...corpo.querySelectorAll('.grade[data-grupo]')].find((g) => g.checkVisibility()) ?? null, 10);
  });
  let conteudo = document.body.dataset.corpo;
  new MutationObserver(() => {
    if (document.body.dataset.corpo === conteudo) return;
    conteudo = document.body.dataset.corpo;
    // casa e tropa escolhidas pedem a mesa; largar a escolha nao a reabre
    const recolhida = document.body.hasAttribute('data-mesa-recolhida');
    if (conteudo === 'grade') aoMudar(); else mostrar(true);
    if (!recolhida) entrar(corpo, 14);
  }).observe(document.body, { attributes: true, attributeFilter: ['data-corpo'] });
  mostrar(true);
  return mostrar;
}

/** O preco de cada construcao, no cartao dela. */
function porPrecos(dados: GameData): void {
  for (const cartao of document.querySelectorAll<HTMLElement>('#menu-build [data-predio]')) {
    const predio = dados.predios.find((p) => p.id === cartao.dataset.predio);
    if (predio === undefined || cartao.querySelector('.preco') !== null) continue;
    const linha = criar('span', 'preco');
    for (const m of ['timber', 'stone'] as const) {
      const icone = criar('img', '');
      icone.src = iconeDoRecurso(m) ?? '';
      icone.alt = temaSertao.mercadorias[m];
      linha.append(icone, criar('b', '', String(predio[m])));
    }
    cartao.append(linha);
  }
}

/** O retrato de quem trabalha na casa aberta, ou do oficio que falta nela. O painel se refaz a cada passo: a imagem mora na moldura dele. */
function montarOficio(dados: GameData, retratos: Readonly<Record<string, string>>): (s: GameState) => void {
  const painel = document.getElementById('painel-predio');
  let desenhado = '';
  let atual: GameState | null = null;
  const pintar = (): void => {
    if (painel === null || atual === null) return;
    const s = atual;
    const casa = s.predios.porId[painel.dataset.predioAberto ?? ''];
    const tipo = casa === undefined ? undefined : dados.predios.find((p) => p.id === casa.tipo)?.trabalhador;
    const url = tipo === undefined || tipo === null ? '' : retratos[`sprites/units/${tipo}/parado.png`] ?? '';
    if (url === desenhado) return;
    desenhado = url;
    painel.toggleAttribute('data-oficio', url !== '');
    if (url === '') painel.style.removeProperty('--oficio'); else painel.style.setProperty('--oficio', `url("${new URL(url, document.baseURI).href}")`);
  };
  // abrir uma casa com o jogo pausado nao traz estado novo: quem avisa e o proprio painel
  if (painel !== null) new MutationObserver(pintar).observe(painel, { attributes: true, attributeFilter: ['data-predio-aberto'] });
  return (s) => { atual = s; pintar(); };
}

function montarTropa(selecao: SelecaoMilitar, soldados: (ids: readonly string[]) => string[], dados: GameData, retratos: Readonly<Record<string, string>>): (s: GameState) => void {
  const lista = criar('ol', 'tropa-por-tipo');
  document.querySelector('#painel-grupo ul')?.after(lista);
  let desenhado = '';
  let ultimo: GameState | null = null;
  const desenhar = (s: GameState): void => {
    ultimo = s;
    const gente = tropaPorTipo(s, soldados(selecao.ids), dados);
    const assinatura = gente.map((g) => `${g.tipo}:${String(g.homens)}:${String(Math.round(g.vida * 40))}`).join();
    if (assinatura === desenhado) return;
    desenhado = assinatura;
    lista.replaceChildren(...gente.map((g) => {
      const item = criar('li', '');
      item.dataset.tipo = g.tipo;
      const retrato = criar('img', '');
      retrato.src = retratos[`sprites/units/${g.tipo}/parado.png`] ?? '';
      retrato.alt = '';
      const barra = criar('span', 'medida');
      const cheio = criar('i', corDaVida(g.vida));
      cheio.style.setProperty('--cheio', String(g.vida));
      barra.append(cheio);
      item.append(retrato, criar('b', '', String(g.homens)), criar('span', 'nome', nomeDaTropa(g.tipo)), barra);
      return item;
    }));
  };
  selecao.aoMudar(() => { if (ultimo !== null) desenhar(ultimo); });
  return desenhar;
}

export function montarHudGibao(o: {
  readonly dados: GameData; readonly relogio: RelogioDaHud; readonly selecaoMilitar: SelecaoMilitar; readonly retratos: Readonly<Record<string, string>>;
  soldados(ids: readonly string[]): string[];
  /** A camera ganha folga do tamanho do que a HUD cobre. */
  cobrir(beiras: Coberto): void;
}): HudGibao {
  montarPlaca();
  arrumarPainelDaCasa(o.retratos);
  const tempo = montarTempo(o.relogio);
  const tropa = montarTropa(o.selecaoMilitar, (ids) => o.soldados(ids), o.dados, o.retratos);
  const retangulo = (id: string): DOMRect[] => { const e = document.getElementById(id); return e === null || !e.checkVisibility() ? [] : [e.getBoundingClientRect()]; };
  const medir = (): void => {
    o.cobrir(cobertoPelaHud({ largura: window.innerWidth, altura: window.innerHeight }, {
      cima: [...retangulo('barra-rapida'), ...retangulo('faixa-alertas')], esquerda: [...retangulo('logo'), ...retangulo('objetivos-da-fase'), ...retangulo('tempo')],
      // a mesa cresce com a casa escolhida: conta o aro, que nao muda, e a grade das construcoes
      baixo: [...retangulo('minimapa'), ...(document.body.dataset.corpo === 'grade' ? retangulo('corpo-aba') : [])], direita: retangulo('abas'),
    }));
  };
  const oficio = montarOficio(o.dados, o.retratos);
  let pronto = false;
  const mostrarMesa = montarMesa(medir);
  window.addEventListener('resize', medir);
  return {
    recolherMesa() { mostrarMesa(false); },
    atualizar(s) {
      tropa(s);
      oficio(s);
      // os cartoes nascem no primeiro estado, e o cartao do objetivo tambem
      if (!pronto) {
        pronto = true;
        porPrecos(o.dados);
        // fase de cerco: nada a construir, e a mesa nao cobre o campo com cartas trancadas
        const cartas = [...document.querySelectorAll('#menu-build [data-predio]')];
        if (cartas.length > 0 && cartas.every((c) => c.getAttribute('aria-disabled') === 'true')) mostrarMesa(false);
        window.requestAnimationFrame(medir);
      }
    },
    // o cartao dos objetivos se redesenha depois da HUD: arruma-se no quadro, que tambem corre com o jogo parado
    tempo() { tempo(); arrumarObjetivos(); marcarZerados(); },
  };
}
