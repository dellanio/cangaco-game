// K-TELA-ROTEIRO-DA-CAMPANHA — o cartao dos objetivos: o que falta, o prazo, os lugares da fase e o botao de reler as falas.
// So le o que recebe pronto (`objetivosNaTela`); so os botoes pegam clique.
import temaSertao from '../../data/theme-sertao.json';
import type { Lugar, ObjetivosNaTela } from '../roteiro-da-campanha';

export interface CartaoDosObjetivos { atualizar(objetivos: ObjetivosNaTela | null): void }
export interface AcoesDosObjetivos { aoVerLugar(lugar: Lugar): void; aoReler(): void }

export function montarObjetivos(textos: { readonly reler: string; readonly verLugar: string }, acoes: AcoesDosObjetivos): CartaoDosObjetivos {
  const cartao = document.createElement('section');
  cartao.id = 'objetivos-da-fase';
  cartao.setAttribute('aria-label', temaSertao.campanha.objetivo);
  cartao.hidden = true;
  const lista = document.createElement('ul');
  const prazo = document.createElement('p');
  prazo.className = 'prazo';
  prazo.setAttribute('role', 'status');
  const botoes = document.createElement('div');
  botoes.className = 'lugares';
  cartao.append(lista, prazo, botoes);
  document.body.append(cartao);

  const botao = (acao: string, texto: string, dica: string, aoClicar: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.acao = acao;
    b.textContent = texto;
    b.title = dica;
    b.addEventListener('click', aoClicar);
    return b;
  };
  let linhasDesenhadas = '';
  let lugaresDesenhados: readonly Lugar[] | null = null;
  return {
    atualizar(o) {
      cartao.hidden = o === null;
      if (o === null) return;
      const chave = JSON.stringify([o.linhas, o.proteger]);
      if (chave !== linhasDesenhadas) {
        linhasDesenhadas = chave;
        const linhas = o.linhas.map((l) => {
          const li = document.createElement('li');
          li.dataset.feito = String(l.feito);
          li.textContent = l.andamento === null ? l.texto : `${l.texto} (${l.andamento})`;
          return li;
        });
        if (o.proteger !== null) {
          const li = document.createElement('li');
          li.className = 'proteger';
          li.textContent = o.proteger;
          linhas.push(li);
        }
        lista.replaceChildren(...linhas);
      }
      prazo.hidden = o.prazo === null;
      if (o.prazo !== null && prazo.textContent !== o.prazo.texto) prazo.textContent = o.prazo.texto;
      prazo.classList.toggle('aperta', o.prazo?.aperta === true);
      // os botoes nascem uma vez: redesenhar sob o dedo perderia o clique
      if (lugaresDesenhados !== o.lugares) {
        lugaresDesenhados = o.lugares;
        botoes.replaceChildren(
          ...o.lugares.map((l) => botao('ver-lugar', l.nome, textos.verLugar.replace('{lugar}', l.nome), () => { acoes.aoVerLugar(l); })),
          botao('reler', textos.reler, textos.reler, () => { acoes.aoReler(); }),
        );
      }
    },
  };
}
