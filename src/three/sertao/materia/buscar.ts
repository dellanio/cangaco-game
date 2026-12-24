/** Busca um arquivo da arte. A rede caida e o 404 dizem os dois o nome da peca: "Failed to fetch" sozinho nao diz o que faltou. */
export async function buscarArte(url: string, oQue: string): Promise<Response> {
  const r = await fetch(url).catch((e: unknown) => { throw new Error(`${oQue}: nao chegou de ${url} (${e instanceof Error ? e.message : String(e)})`); });
  if (!r.ok) throw new Error(`${oQue}: ${r.status} em ${url}`);
  return r;
}
