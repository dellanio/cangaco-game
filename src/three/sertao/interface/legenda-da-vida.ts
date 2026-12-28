// K-TELA-DICA-FORA-DA-LUTA — o que e a barrinha dos retratos: a mesma cor do chao, com o nome ao lado, embaixo do nome da tropa.
export function criarLegendaDaVida(barra: HTMLElement): void {
  const linha = document.createElement('p');
  linha.className = 'legenda-da-vida';
  for (const faixa of ['boa', 'meia', 'pouca']) {
    const amostra = document.createElement('i');
    amostra.dataset.vida = faixa;
    amostra.setAttribute('aria-hidden', 'true');
    linha.append(amostra);
  }
  linha.append('Vida');
  linha.title = 'Verde: vida de sobra. Âmbar: metade ou menos. Vermelha: um quarto ou menos.';
  barra.append(linha);
}
