// K-TELA-DICA-FORA-DA-LUTA — o que e a barrinha dos cartoes da tropa: a mesma tinta dela, com o nome ao lado.
export function criarLegendaDaVida(barra: HTMLElement): void {
  const linha = document.createElement('p');
  linha.className = 'legenda-da-vida';
  for (const cor of ['verde', 'ambar', 'vermelho']) {
    const amostra = document.createElement('i');
    amostra.className = cor;
    amostra.setAttribute('aria-hidden', 'true');
    linha.append(amostra);
  }
  linha.append('Vida');
  linha.title = 'Verde: vida de sobra. Âmbar: metade ou menos. Vermelha: um quarto ou menos.';
  barra.append(linha);
}
