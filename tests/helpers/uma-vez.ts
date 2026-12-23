/**
 * Guarda o resultado da primeira chamada. Serve para a corrida longa de simulacao que mais de um caso le: o passo e
 * deterministico, entao refaze-la so gasta o limite de tempo do caso. Preguicoso: um caso rodado sozinho (`-t`) tambem funciona.
 */
export function umaVez<T>(fazer: () => T): () => T {
  let guardado: { readonly valor: T } | null = null;
  return () => (guardado ??= { valor: fazer() }).valor;
}
