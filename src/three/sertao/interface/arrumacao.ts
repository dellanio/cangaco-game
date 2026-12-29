// K-TELA-HUD-GIBAO-REFINO — o que a HUD de gibao arruma nas partes de `src/ui/`, sem mudar o que elas fazem: a ordem do menu, o trilho cheio e o
// quartel com retrato e o motivo dito uma vez. So `sertao.html` usa.

/** O motivo que todas repetem, ou `null` se alguma nao tem motivo ou tem outro. Pura. */
export function motivoDeTodas(motivos: readonly (string | null)[]): string | null {
  const primeiro = motivos[0] ?? null;
  return motivos.length > 1 && primeiro !== null && motivos.every((m) => m === primeiro) ? primeiro : null;
}

/** Quanto do trilho esta cheio, em por cento. Pura. */
export function cheioDoTrilho(valor: number, minimo: number, maximo: number): number {
  return maximo <= minimo ? 0 : Math.max(0, Math.min(100, ((valor - minimo) / (maximo - minimo)) * 100));
}

/** A ordem do menu: continuar quando ha partida; senao novo jogo na frente e o continuar apagado no fim. Pura. */
export function ordemDoMenu(acoes: readonly string[], podeContinuar: boolean): string[] {
  const resto = acoes.filter((a) => a !== 'continuar' && a !== 'novo');
  const ha = (a: string): string[] => (acoes.includes(a) ? [a] : []);
  return podeContinuar ? [...ha('continuar'), ...ha('novo'), ...resto] : [...ha('novo'), ...resto, ...ha('continuar')];
}

export function arrumarMenu(): void {
  const continuar = document.querySelector<HTMLElement>('#menu-inicial [data-acao="continuar"]');
  const lista = document.querySelector<HTMLElement>('#menu-inicial [data-acao="novo"]')?.closest<HTMLElement>('.opcoes');
  if (continuar === null || lista === null || lista === undefined) return;
  // o botao que tem motivo vem embrulhado com ele: quem muda de lugar e o filho da lista
  const itens = [...lista.children].map((item) => ({ item, acao: item.matches('[data-acao]') ? item.getAttribute('data-acao') : item.querySelector('[data-acao]')?.getAttribute('data-acao') ?? null }));
  for (const acao of ordemDoMenu(itens.map((i) => i.acao ?? ''), continuar.getAttribute('aria-disabled') !== 'true' && !continuar.hasAttribute('disabled'))) {
    const achado = itens.find((i) => i.acao === acao);
    if (achado !== undefined) lista.append(achado.item);
  }
}

/** Todo trilho da pagina mostra ate onde esta cheio, mexido pelo jogador ou pelo jogo. */
export function encherTrilhos(): void {
  const encher = (): void => {
    for (const t of document.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
      const cheio = `${cheioDoTrilho(t.valueAsNumber, Number(t.min === '' ? 0 : t.min), Number(t.max === '' ? 100 : t.max)).toFixed(1)}%`;
      if (t.style.getPropertyValue('--cheio') !== cheio) t.style.setProperty('--cheio', cheio);
    }
  };
  for (const evento of ['input', 'change', 'click', 'keyup']) document.addEventListener(evento, () => { window.requestAnimationFrame(encher); });
  encher();
}

/** O objetivo e o andamento dele: "Derrube o acampamento (cairam 0 de 2 predios)" vira duas linhas. `null` quando nao ha andamento. Pura. */
export function partirAndamento(texto: string): { readonly objetivo: string; readonly andamento: string } | null {
  const m = /^(.+?) \(([^()]*\d[^()]*)\)$/.exec(texto);
  return m === null ? null : { objetivo: m[1] ?? '', andamento: m[2] ?? '' };
}

/** A barra de cima: o recurso que acabou muda de cor. */
export function marcarZerados(): void {
  for (const v of document.querySelectorAll<HTMLElement>('#barra-rapida .valor')) { const zero = String(v.textContent === '0'); if (v.dataset['zerado'] !== zero) v.dataset['zerado'] = zero; }
}

/** O cartao dos objetivos: o andamento em linha propria. O texto para quem le a pagina continua o mesmo. */
export function arrumarObjetivos(): void {
  for (const li of document.querySelectorAll<HTMLElement>('#objetivos-da-fase li:not([data-arrumado])')) {
    li.dataset['arrumado'] = '';
    const partes = partirAndamento(li.textContent);
    if (partes === null) continue;
    const pedaco = (classe: string, texto: string): HTMLSpanElement => { const e = document.createElement('span'); e.className = classe; e.textContent = texto; return e; };
    li.replaceChildren(partes.objetivo, pedaco('sinal', ' ('), pedaco('andamento', partes.andamento), pedaco('sinal', ')'));
  }
}

/** O painel da casa se refaz inteiro: cada vez que ele muda, a grade de soldados ganha os retratos e o motivo comum. */
export function arrumarPainelDaCasa(retratos: Readonly<Record<string, string>>): void {
  const painel = document.getElementById('painel-predio');
  if (painel === null) throw new Error('arrumacao: a pagina nao tem #painel-predio');
  const arrumar = (): void => {
    // o que esta zerado no armazem recua, para o que ha aparecer
    for (const b of painel.querySelectorAll<HTMLElement>('.grade-de-aceite button.aceite:not([data-zerado])')) b.dataset['zerado'] = String(/(^|\D)0$/.test(b.textContent.trim()));
    for (const grade of painel.querySelectorAll<HTMLElement>('.grade-de-botoes:not([data-arrumada])')) {
      grade.dataset['arrumada'] = '';
      const botoes = [...grade.querySelectorAll<HTMLButtonElement>(':scope > button[data-tipo]')];
      for (const b of botoes) {
        const url = retratos[`sprites/units/${b.dataset['tipo'] ?? ''}/parado.png`];
        if (url === undefined) continue;
        const img = document.createElement('img');
        img.src = url; img.alt = ''; img.draggable = false;
        b.prepend(img);
      }
      const motivo = motivoDeTodas(botoes.map((b) => b.querySelector('.detalhe')?.textContent ?? null));
      if (motivo === null) continue;
      grade.dataset['mesmoMotivo'] = '';
      const aviso = document.createElement('p');
      aviso.className = 'motivo-de-todos';
      aviso.textContent = `${motivo.charAt(0).toUpperCase()}${motivo.slice(1)}`;
      grade.prepend(aviso);
    }
  };
  new MutationObserver(arrumar).observe(painel, { childList: true, subtree: true });
  arrumar();
}
