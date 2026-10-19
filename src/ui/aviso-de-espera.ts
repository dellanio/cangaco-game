// J-TELA-SALA-POR-LINK — o aviso em cima do jogo numa sala: "Esperando <nome>…", "<nome> caiu…". So escreve texto;
// quem decide o que dizer e `rede/partida-da-sala.ts`.
export interface AvisoDeEspera {
  atualizar(texto: string | null): void;
}

export function montarAvisoDeEspera(): AvisoDeEspera {
  const elemento = document.createElement('div');
  elemento.id = 'aviso-de-espera';
  elemento.setAttribute('role', 'status');
  elemento.hidden = true;
  document.body.append(elemento);
  let ultimo: string | null = null;
  return {
    atualizar(texto) {
      if (texto === ultimo) return;
      ultimo = texto;
      elemento.hidden = texto === null;
      elemento.textContent = texto ?? '';
    },
  };
}
