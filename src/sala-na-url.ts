// J-TELA-SALA-POR-LINK — o que a URL diz sobre a sala. Funcoes puras (o teste as cobre sem navegador).

const CAMINHO_DA_SALA = /^\/sala\/([A-Za-z0-9]{4})\/?$/;

/** O codigo (em maiusculas) de `/sala/<CODIGO>`, ou `null` se o caminho nao e de uma sala. */
export function codigoDaSalaNoCaminho(caminho: string): string | null {
  const achado = CAMINHO_DA_SALA.exec(caminho);
  return achado === null ? null : (achado[1] ?? '').toUpperCase();
}

/** `?sala=nova` — o "Criar outra sala": a pagina abre direto no pedido de nome para criar uma sala. */
export function pedeSalaNova(busca: string): boolean {
  return new URLSearchParams(busca).get('sala') === 'nova';
}

/**
 * MIG-THREE-SALA-EM-REDE — os enderecos da sala na pagina 3D. `/sala/<CODIGO>` e do 2D (o servidor entrega o `index.html`
 * nesse caminho), entao o convite do 3D volta para a propria pagina, com `?entrar=<CODIGO>`. O `?servidor=` acompanha.
 */
export function enderecosDaSala(local: { readonly origin: string; readonly pathname: string; readonly search: string }): {
  convite(codigo: string): string; readonly menu: string; readonly novaSala: string;
} {
  const servidor = new URLSearchParams(local.search).get('servidor');
  const resto = servidor !== null && servidor !== '' ? `&servidor=${servidor}` : '';
  return {
    convite: (codigo) => `${local.origin}${local.pathname}?entrar=${codigo}${resto}`,
    menu: `${local.pathname}?menu${resto}`,
    novaSala: `${local.pathname}?sala=nova${resto}`,
  };
}

/** O codigo (em maiusculas) de `?entrar=<CODIGO>`, ou `null` se a busca nao e um convite. */
export function conviteNaBusca(busca: string): string | null {
  return codigoDaSalaNoCaminho(`/sala/${new URLSearchParams(busca).get('entrar') ?? ''}`);
}

/**
 * O endereco do WebSocket: o mesmo host da pagina, em `/ws` (o Caddy repassa). `?servidor=host:porta` troca o host (o
 * roteiro e o desenvolvimento, em que o servidor de salas esta noutra porta).
 */
export function enderecoDoServidor(local: { readonly protocol: string; readonly host: string; readonly search: string }): string {
  const esquema = local.protocol === 'https:' ? 'wss' : 'ws';
  const outro = new URLSearchParams(local.search).get('servidor');
  return `${esquema}://${outro !== null && outro !== '' ? outro : local.host}/ws`;
}
