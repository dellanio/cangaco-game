// A etiqueta junto da planta: nome, preco e, quando nao cabe, por que. O jogador nao precisa tirar o olho do terreno.
import temaSertao from '../../../../data/theme-sertao.json';
import { gameData } from '../../../sim/data';
import type { Previa, RecusaNoChao } from '../sinais/previa';

const TEMA = temaSertao.plantaFantasma;
const RECUSAS = TEMA.recusas as Readonly<Record<string, string>>;
const NOMES = temaSertao.predios as Readonly<Record<string, { readonly nome: string }>>;

/** O motivo da sim em palavra de gente. Motivo novo sem texto falha alto no teste, e na tela aparece o id. */
export const textoDaRecusa = (motivo: string): string => RECUSAS[motivo] ?? motivo;

export function linhasDaPrevia(p: Previa): { readonly titulo: string; readonly preco: string; readonly recusa: string } {
  const { timber, stone } = temaSertao.mercadorias;
  const recusa = p.motivo !== null ? textoDaRecusa(p.motivo) : p.incerto ? TEMA.incerto : '';
  if (p.predio !== null) {
    const def = gameData.predios.find((d) => d.id === p.predio);
    return { titulo: NOMES[p.predio]?.nome ?? p.predio, preco: def === undefined ? '' : `${timber} ${def.timber} · ${stone} ${def.stone}`, recusa };
  }
  return { titulo: '', preco: p.pedras > 0 ? `${stone} ${p.pedras}` : '', recusa };
}

/** O que a regra respondeu, em palavra de gente, sem contar o que o jogador nao ve. */
export const textoDaRecusaNoChao = (r: RecusaNoChao): string => (r.motivo === null ? TEMA.escondido : textoDaRecusa(r.motivo));

const AVISO_MS = 2600;
export interface AvisoNoChao { avisar(r: RecusaNoChao, agoraMs: number): void; quadro(agoraMs: number, onde: (x: number, z: number) => { readonly x: number; readonly y: number }): void; apagar(): void; readonly texto: string | null }

/** O "nao" da regra escrito em cima do lugar pedido: fica o tempo de ler e some. */
export function montarAvisoNoChao(vidro: HTMLElement): AvisoNoChao {
  const caixa = document.createElement('div');
  caixa.dataset.avisoNoChao = '';
  caixa.hidden = true;
  caixa.setAttribute('role', 'status');
  caixa.style.cssText = 'grid-area:1/1;padding:3px 9px 4px;background:#22160eeb;border:1.5px solid #fa705c;border-radius:3px;'
    + 'color:#ffb9a8;font:600 13px/1.25 Georgia,serif;text-align:center;white-space:nowrap;pointer-events:none';
  vidro.append(caixa);
  let atual: { r: RecusaNoChao; ate: number } | null = null;
  const apagar = (): void => { atual = null; caixa.hidden = true; };
  return {
    get texto() { return atual === null ? null : caixa.textContent; },
    apagar,
    avisar(r, agoraMs) { atual = { r, ate: agoraMs + AVISO_MS }; caixa.textContent = textoDaRecusaNoChao(r); caixa.hidden = false; },
    quadro(agoraMs, onde) {
      if (atual === null) return;
      if (agoraMs > atual.ate) { apagar(); return; }
      const { lote } = atual.r;
      const p = onde(lote.gx + lote.largo / 2, lote.gy);
      caixa.style.marginLeft = `${Math.round(p.x - caixa.offsetWidth / 2)}px`; caixa.style.marginTop = `${Math.round(p.y - caixa.offsetHeight - 6)}px`;
    },
  };
}

export const PLACA_DO_LUGAR_MS = 6000;
export interface LugarNoMapa { readonly nome: string; readonly gx: number; readonly gy: number }
export interface PlacaDoLugar { fincar(l: LugarNoMapa, agoraMs: number, fixo?: boolean): void; quadro(agoraMs: number, onde: (x: number, z: number) => { readonly x: number; readonly y: number }): void; apagar(): void; readonly nome: string | null }

/** K-TELA-ROTEIRO-DA-CAMPANHA — a placa que o botao do lugar finca no ponto dele: no escuro da nevoa, e ela que diz onde se chegou. So o nome. */
export function montarPlacaDoLugar(vidro: HTMLElement): PlacaDoLugar {
  const caixa = document.createElement('div');
  caixa.dataset.placaDoLugar = '';
  caixa.hidden = true;
  caixa.setAttribute('role', 'status');
  const tabua = caixa.appendChild(document.createElement('b'));
  vidro.append(caixa);
  let atual: { l: LugarNoMapa; ate: number } | null = null;
  const apagar = (): void => { atual = null; caixa.hidden = true; };
  return {
    get nome() { return atual === null ? null : atual.l.nome; },
    apagar,
    fincar(l, agoraMs, fixo) { atual = { l, ate: fixo ? Infinity : agoraMs + PLACA_DO_LUGAR_MS }; tabua.textContent = l.nome; caixa.dataset.postoFixo = fixo ? 'sim' : 'nao'; caixa.hidden = false; },
    quadro(agoraMs, onde) {
      if (atual === null) return;
      if (agoraMs > atual.ate) { apagar(); return; }
      const p = onde(atual.l.gx + 0.5, atual.l.gy + 0.5);
      caixa.style.marginLeft = `${Math.round(p.x - caixa.offsetWidth / 2)}px`; caixa.style.marginTop = `${Math.round(p.y - caixa.offsetHeight)}px`;
    },
  };
}

export interface Etiqueta { mostrar(p: Previa | null, x: number, y: number): void }

export function montarEtiqueta(vidro: HTMLElement): Etiqueta {
  const caixa = document.createElement('div');
  caixa.dataset.etiquetaDaPlanta = '';
  caixa.hidden = true;
  caixa.style.cssText = 'grid-area:1/1;padding:3px 9px 4px;background:#22160eeb;border:1.5px solid #6d4a2c;border-radius:3px;'
    + 'color:#f4e3bd;font:600 13px/1.25 Georgia,serif;text-align:center;white-space:nowrap;pointer-events:none';
  const partes = ['b', 'div', 'div'].map((t) => caixa.appendChild(document.createElement(t)));
  partes[2]!.style.cssText = 'color:#ff9a84';
  vidro.append(caixa);
  let anterior: Previa | null = null;
  let largura = 0;
  return {
    mostrar(p, x, y) {
      if (p !== anterior) {
        anterior = p;
        const l = p === null ? null : linhasDaPrevia(p);
        const textos = l === null ? ['', '', ''] : [l.titulo, l.preco, l.recusa];
        textos.forEach((t, i) => { partes[i]!.textContent = t; partes[i]!.hidden = t === ''; });
        caixa.style.borderColor = p !== null && !p.cabe && p.motivo !== null ? '#fa705c' : p?.incerto === true ? '#ffb54a' : '#6d4a2c';
        partes[2]!.style.color = p?.incerto === true ? '#ffcf8a' : '#ff9a84';
        caixa.hidden = textos.every((t) => t === '');
        largura = caixa.offsetWidth;
      }
      if (!caixa.hidden) { caixa.style.marginLeft = `${Math.round(x - largura / 2)}px`; caixa.style.marginTop = `${Math.round(y)}px`; }
    },
  };
}
