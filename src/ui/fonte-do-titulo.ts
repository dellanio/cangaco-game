// K-TELA-FONTE-NAO-PRENDE-A-PAGINA — a fonte do titulo (Alfa Slab One) vem do Google, e o jogo nao espera por ela. Dentro do `estilo.css`, por
// `@import`, ela segurava a abertura: o navegador so roda o jogo com as folhas do HTML inteiras, e um endereco que nao responde nunca termina.
// Aqui ela e pedida depois de a pagina carregar. Enquanto nao chega (ou se nunca chegar), o titulo usa a serifa do sistema (`--fonte-display`).
export const ENDERECO_DA_FONTE = 'https://fonts.googleapis.com/css2?family=Alfa+Slab+One&display=swap';

export function pedirFonteDoTitulo(pagina: Document, janela: Window): void {
  const pedir = (): void => {
    const folha = pagina.createElement('link');
    folha.rel = 'stylesheet';
    folha.href = ENDERECO_DA_FONTE;
    pagina.head.append(folha);
  };
  // depois do `load`: pedida antes, a folha travada ainda deixaria a pagina "carregando" para sempre
  if (pagina.readyState === 'complete') pedir();
  else janela.addEventListener('load', pedir, { once: true });
}
