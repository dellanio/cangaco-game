// K-TELA-AVISO-QUE-SE-LE — o que e a mancha riscada no chao. A linha mora na barra da tropa, e nao no mapa, e so existe enquanto
// a mancha existe: quem manda e a propria mancha, quadro a quadro, tambem com o jogo pausado.
import type { Camada } from '../nucleo/camada';

export function criarLegendaDoAlcance(barra: HTMLElement, haMancha: () => boolean): Camada {
  const linha = document.createElement('p');
  linha.className = 'legenda-do-alcance';
  linha.hidden = true;
  const amostra = document.createElement('i');
  amostra.setAttribute('aria-hidden', 'true');
  linha.append(amostra, 'Alcance do tiro');
  linha.title = 'O chão riscado é onde os atiradores escolhidos acertam sem sair do lugar.';
  barra.append(linha);
  return {
    sincronizar() { /* a mancha muda no quadro, e nao no passo */ },
    desenhar() { const some = !haMancha(); if (linha.hidden !== some) linha.hidden = some; },
    reiniciar() { linha.hidden = true; },
    descartar() { linha.remove(); },
  };
}
