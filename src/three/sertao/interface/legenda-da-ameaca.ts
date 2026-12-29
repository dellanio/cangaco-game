// K-TELA-AMEACA-POR-CIMA — o que e cada marca roxa do campo. A linha mora na mesa da tropa e so mostra as formas que estao a
// vista agora: quem manda e a propria luta desenhada, quadro a quadro, tambem com o jogo pausado.
import type { Camada } from '../nucleo/camada';
import type { Ameaca } from '../sinais/luta';

const NOMES: Readonly<Record<Ameaca['classe'], string>> = { mao: 'Arma de mão', tiro: 'Tiro', cavalo: 'Cavalo' };

export function criarLegendaDaAmeaca(barra: HTMLElement, sinais: () => readonly Ameaca[]): Camada {
  const linha = document.createElement('p');
  linha.className = 'legenda-da-ameaca';
  linha.hidden = true;
  linha.title = 'A marca roxa fica no pé de quem ameaça a tropa escolhida. A forma diz com que arma.';
  linha.append('Ameaça');
  const partes = (Object.keys(NOMES) as Ameaca['classe'][]).map((classe) => {
    const parte = document.createElement('span');
    parte.dataset.classe = classe;
    parte.hidden = true;
    const amostra = document.createElement('i');
    amostra.setAttribute('aria-hidden', 'true');
    parte.append(amostra, NOMES[classe]);
    linha.append(parte);
    return { classe, parte };
  });
  barra.append(linha);
  return {
    sincronizar() { /* a ameaca muda no quadro, com a mao, e nao so no passo */ },
    desenhar() {
      const agora = sinais();
      for (const { classe, parte } of partes) { const some = !agora.some((s) => s.classe === classe); if (parte.hidden !== some) parte.hidden = some; }
      if (linha.hidden !== (agora.length === 0)) linha.hidden = agora.length === 0;
    },
    reiniciar() { linha.hidden = true; },
    descartar() { linha.remove(); },
  };
}
