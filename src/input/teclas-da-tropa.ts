/**
 * K-COMBATE-PARAR-DIVIDIR-JUNTAR — as teclas do bando que esta na mao: parar, dividir e juntar. As teclas vem do inventario
 * (`input/atalhos.ts`), e a segurada vale uma vez so. O alvo do evento entra por parametro, como nos outros ouvintes.
 */
import { atalhoDeId, casa } from './atalhos';

export interface ControleDaTropa {
  parar(): void;
  dividir(): void;
  juntar(): void;
}

type EventoDeTecla = Event & { readonly key?: string; readonly repeat?: boolean };

export function ligarTeclasDaTropa(controle: ControleDaTropa, alvo: EventTarget): () => void {
  const teclas = [
    [atalhoDeId('parar-tropa'), () => { controle.parar(); }],
    [atalhoDeId('dividir-tropa'), () => { controle.dividir(); }],
    [atalhoDeId('juntar-tropa'), () => { controle.juntar(); }],
  ] as const;
  const aoTeclar = (evento: Event): void => {
    const tecla = evento as EventoDeTecla;
    if (tecla.repeat === true) return;
    // quem digita num campo de texto nao comanda a tropa
    const onde = evento.target as { readonly tagName?: string } | null;
    if (onde?.tagName === 'INPUT' || onde?.tagName === 'TEXTAREA') return;
    for (const [atalho, fazer] of teclas) if (atalho !== undefined && casa(atalho, tecla)) { fazer(); return; }
  };
  alvo.addEventListener('keydown', aoTeclar);
  return () => { alvo.removeEventListener('keydown', aoTeclar); };
}
