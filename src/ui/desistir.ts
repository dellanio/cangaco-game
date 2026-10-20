// J-TELA-PAUSA-E-DESISTENCIA — o botao "Desistir da partida" no bloco de Opcoes, com confirmacao em duas etapas (o primeiro
// aperto so pergunta). So existe numa sala. So escreve DOM; quem manda o `Surrender` e o `main.ts` (`rede.desistir()`).
import temaSertao from '../../data/theme-sertao.json';

const textos = temaSertao.sala;

export interface Desistir {
  fechar(): void;
}

export function montarDesistir(aoConfirmar: () => void): Desistir | null {
  const opcoes = document.getElementById('opcoes');
  if (opcoes === null) return null;
  const raiz = document.createElement('section');
  raiz.className = 'desistir';
  const botao = (acao: string, rotulo: string, aoClicar: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.acao = acao;
    b.textContent = rotulo;
    b.addEventListener('click', aoClicar);
    return b;
  };
  const pergunta = document.createElement('div');
  pergunta.className = 'desistir-confirma';
  pergunta.hidden = true;
  const texto = document.createElement('p');
  texto.textContent = textos.desistirConfirma;
  const principal = botao('desistir', textos.desistir, () => { pergunta.hidden = false; principal.hidden = true; });
  pergunta.append(
    texto,
    botao('desistir-sim', textos.desistirSim, () => { pergunta.hidden = true; principal.hidden = false; aoConfirmar(); }),
    botao('desistir-nao', textos.desistirNao, () => { pergunta.hidden = true; principal.hidden = false; }),
  );
  raiz.append(principal, pergunta);
  opcoes.append(raiz);
  return { fechar: () => { raiz.remove(); } };
}
