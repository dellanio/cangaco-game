def edita(p, trocas):
    b=open(p,'rb').read(); crlf=b'\r\n' in b; t=b.decode('utf8').replace('\r\n','\n')
    for a,n in trocas:
        assert t.count(a)==1,(p,a,t.count(a)); t=t.replace(a,n)
    open(p,'wb').write((t.replace('\n','\r\n') if crlf else t).encode('utf8'))
edita('tools/sertao/isolamento.mjs',[
(""" * `ler(caminho)` devolve o texto ou `null`: o teste passa uma arvore de mentira para plantar a violacao.
 */
export function fechoDeImports(entradas, ler = lerDoDisco) {
  const visto = new Map();
""",""" * `ler(caminho)` devolve o texto ou `null`: o teste passa uma arvore de mentira para plantar a violacao.
 * Cada caminho e lido uma vez so (K-ENTREGA-ISOLAMENTO-LE-UMA-VEZ): descobrir a extensao e abrir o arquivo pedem o mesmo texto.
 */
export function fechoDeImports(entradas, ler = lerDoDisco) {
  const visto = new Map();
  const textos = new Map();
  const textoDe = (caminho) => {
    if (!textos.has(caminho)) textos.set(caminho, ler(caminho));
    return textos.get(caminho);
  };
"""),
("    const texto = ler(arquivo);\n","    const texto = textoDe(arquivo);\n"),
("find((c) => ler(c) !== null)","find((c) => textoDe(c) !== null)"),
("""export function violacoesDosImports(entradas, ler) {
  const fecho = fechoDeImports(entradas, ler);
  return [...fecho.keys()]""","""/** As violacoes de um fecho ja montado. */
export function violacoesDoFecho(fecho) {
  return [...fecho.keys()]"""),
("""    return motivo === null ? [] : [{ arquivo: a, motivo, corrente: corrente(fecho, a) }];
  });
}
""","""    return motivo === null ? [] : [{ arquivo: a, motivo, corrente: corrente(fecho, a) }];
  });
}

export function violacoesDosImports(entradas, ler) {
  return violacoesDoFecho(fechoDeImports(entradas, ler));
}
"""),
])
